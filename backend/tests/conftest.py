"""
Shared pytest fixtures for the backend test suite.

All tests patch `gemini_client` so no real network call to Google Gemini
is ever made during testing — this keeps CI fast, free, and deterministic.
"""

import json
from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture
def client() -> TestClient:
    return TestClient(app)


@pytest.fixture
def mock_gemini_text(monkeypatch):
    """Patch `generate_text` on the shared gemini_client to return a fixed string."""

    def _apply(return_value: str = "This is a mocked AI reply."):
        mock = AsyncMock(return_value=return_value)
        monkeypatch.setattr("app.services.gemini_client.gemini_client.generate_text", mock)
        return mock

    return _apply


@pytest.fixture
def mock_gemini_json(monkeypatch):
    """Patch `generate_json` on the shared gemini_client to return a fixed dict."""

    def _apply(return_value: dict):
        mock = AsyncMock(return_value=return_value)
        monkeypatch.setattr("app.services.gemini_client.gemini_client.generate_json", mock)
        return mock

    return _apply
