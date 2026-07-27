"""
Thin wrapper around the Google Gemini API.

All Gemini calls in the app go through `GeminiClient` so that:
- API key validation happens in one place.
- Timeouts, rate limits, and failures are translated into typed
  `MailPilotError` subclasses that the routers/handlers already know
  how to turn into friendly JSON responses.
- JSON-mode responses (summarize/explain) get parsed and validated
  consistently.
"""

from __future__ import annotations

import asyncio
import json
import logging
import re

from google import genai
from google.genai import errors as genai_errors

from app.config import settings
from app.utils.exceptions import (
    GeminiRateLimitError,
    GeminiTimeoutError,
    GeminiUnavailableError,
    InvalidAIResponseError,
    MissingAPIKeyError,
)

logger = logging.getLogger("mailpilot.gemini")

_CODE_FENCE_RE = re.compile(r"^```(?:json)?\s*|\s*```$", re.MULTILINE)


class GeminiClient:
    """Wraps `google-genai` calls with MailPilot's error handling conventions."""

    def __init__(self) -> None:
        self._client: genai.Client | None = None

    def _get_client(self) -> genai.Client:
        if not settings.gemini_api_key:
            raise MissingAPIKeyError()
        if self._client is None:
            self._client = genai.Client(api_key=settings.gemini_api_key)
        return self._client

    async def generate_text(self, prompt: str, temperature: float = 0.7) -> str:
        """Send a prompt to Gemini and return the raw text response."""

        client = self._get_client()

        try:
            response = await asyncio.wait_for(
                asyncio.to_thread(
                    client.models.generate_content,
                    model=settings.gemini_model,
                    contents=prompt,
                    config={"temperature": temperature},
                ),
                timeout=settings.gemini_timeout_seconds,
            )
        except asyncio.TimeoutError as exc:
            logger.error("Gemini request timed out after %ss", settings.gemini_timeout_seconds)
            raise GeminiTimeoutError() from exc
        except genai_errors.ClientError as exc:
            status_code = getattr(exc, "code", None)
            if status_code == 429:
                logger.warning("Gemini rate limit hit: %s", exc)
                raise GeminiRateLimitError() from exc
            logger.error("Gemini client error: %s", exc)
            raise GeminiUnavailableError() from exc
        except genai_errors.ServerError as exc:
            logger.error("Gemini server error: %s", exc)
            raise GeminiUnavailableError() from exc
        except Exception as exc:  # noqa: BLE001 - translate any unexpected failure
            logger.exception("Unexpected error calling Gemini")
            raise GeminiUnavailableError() from exc

        text = getattr(response, "text", None)
        if not text or not text.strip():
            logger.error("Gemini returned an empty response")
            raise InvalidAIResponseError()

        return text.strip()

    async def generate_json(self, prompt: str, temperature: float = 0.4) -> dict:
        """Send a prompt expecting a strict JSON response and parse it safely."""

        raw = await self.generate_text(prompt, temperature=temperature)
        cleaned = _CODE_FENCE_RE.sub("", raw).strip()

        try:
            return json.loads(cleaned)
        except json.JSONDecodeError as exc:
            logger.error("Failed to parse Gemini JSON response: %s | raw=%s", exc, cleaned[:500])
            raise InvalidAIResponseError(
                "AI returned a response in an unexpected format. Please try again."
            ) from exc


# Singleton instance used across routers
gemini_client = GeminiClient()
