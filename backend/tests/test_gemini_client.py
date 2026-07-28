"""
Regression tests for app.services.gemini_client.GeminiClient.

These tests mock `client.interactions.create` directly (the real
google-genai call) rather than mocking our own wrapper, so they actually
exercise the error-translation logic in gemini_client.py -- including the
exact 401 ACCESS_TOKEN_TYPE_UNSUPPORTED failure mode this module was
rewritten to handle and surface clearly in logs.
"""

from unittest.mock import MagicMock, patch

import pytest
from google.genai import errors as genai_errors

from app.services.gemini_client import GeminiClient
from app.utils.exceptions import (
    GeminiRateLimitError,
    GeminiUnavailableError,
    InvalidAIResponseError,
)


@pytest.fixture(autouse=True)
def fake_api_key(monkeypatch):
    """Ensure settings.gemini_api_key is truthy so _get_client() doesn't
    short-circuit with MissingAPIKeyError before reaching our mocked client."""
    monkeypatch.setattr("app.services.gemini_client.settings.gemini_api_key", "AQ.fake-test-key")


def _make_client_error(code: int, message: str, status: str) -> genai_errors.ClientError:
    response_json = {"error": {"message": message, "status": status}}
    return genai_errors.ClientError(code=code, response_json=response_json)


@pytest.mark.asyncio
async def test_401_access_token_type_unsupported_is_surfaced_as_unavailable(monkeypatch):
    """The exact failure mode reported: Google rejects the key with a 401
    and reason ACCESS_TOKEN_TYPE_UNSUPPORTED. This must not crash the app,
    and must produce a friendly (but honest) error to the caller while the
    real detail is logged."""

    client = GeminiClient()
    client._client = MagicMock()
    error = _make_client_error(
        401,
        "Request had invalid authentication credentials. Expected OAuth 2 access "
        "token, login cookie or other valid authentication credential.",
        "UNAUTHENTICATED",
    )
    client._client.interactions.create = MagicMock(side_effect=error)

    with pytest.raises(GeminiUnavailableError) as exc_info:
        await client.generate_text("hello")

    assert "credentials" in exc_info.value.message.lower()
    assert exc_info.value.status_code == 503


@pytest.mark.asyncio
async def test_429_rate_limit_is_mapped_correctly(monkeypatch):
    client = GeminiClient()
    client._client = MagicMock()
    error = _make_client_error(429, "Resource exhausted", "RESOURCE_EXHAUSTED")
    client._client.interactions.create = MagicMock(side_effect=error)

    with pytest.raises(GeminiRateLimitError):
        await client.generate_text("hello")


@pytest.mark.asyncio
async def test_empty_response_raises_invalid_ai_response(monkeypatch):
    client = GeminiClient()
    client._client = MagicMock()
    fake_interaction = MagicMock()
    fake_interaction.output_text = ""
    fake_interaction.id = "fake-id"
    client._client.interactions.create = MagicMock(return_value=fake_interaction)

    with pytest.raises(InvalidAIResponseError):
        await client.generate_text("hello")


@pytest.mark.asyncio
async def test_successful_call_returns_output_text(monkeypatch):
    client = GeminiClient()
    client._client = MagicMock()
    fake_interaction = MagicMock()
    fake_interaction.output_text = "  Hello from Gemini  "
    client._client.interactions.create = MagicMock(return_value=fake_interaction)

    result = await client.generate_text("hello")
    assert result == "Hello from Gemini"

    # Confirm we call the Interactions API (not the legacy generate_content)
    # in stateless mode, matching the current recommended usage.
    _, kwargs = client._client.interactions.create.call_args
    assert kwargs["store"] is False
    assert "generation_config" in kwargs
