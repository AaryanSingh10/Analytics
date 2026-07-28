"""
Thin wrapper around the Google Gemini API.

IMPORTANT — August 2026 migration note:
This module was migrated off the legacy `client.models.generate_content(...)`
call and onto the **Interactions API** (`client.interactions.create(...)`).
Reasons:

1. Google AI Studio now issues "Auth keys" (prefix `AQ.`) instead of the old
   "Standard keys" (prefix `AIza`). Standard keys are rejected entirely
   starting September 2026.
2. The Interactions API is Google's current, GA, actively-supported
   interface and is documented as the interface to use going forward.
   It requires `google-genai>=2.3.0` (see requirements.txt, pinned higher).
3. The previous `google-genai==0.3.0` pin was from the SDK's earliest days
   (mid-2024) — over two years of API evolution behind current.

All Gemini calls in the app go through `GeminiClient` so that:
- API key validation happens in one place.
- Timeouts, rate limits, and failures are translated into typed
  `MailPilotError` subclasses that the routers/handlers already know
  how to turn into friendly JSON responses.
- The *real* Google error (code/status/message) is always logged
  server-side, even though the client only ever sees a friendly message.
  This matters: if Google's backend ever rejects a key for any reason,
  Render's logs will show the exact `status`/`message` Google returned,
  not just "AI service unavailable".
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


def _log_api_error(exc: genai_errors.APIError, context: str) -> None:
    """Log the full detail Google actually returned, not just our friendly message.

    This is the single most useful debugging line in this file: if a key,
    auth type, or model name is ever rejected again, this line in Render's
    logs will show Google's exact code/status/message instead of forcing
    another guessing game.
    """
    logger.error(
        "Gemini API error during %s -> code=%s status=%s message=%s details=%s",
        context,
        getattr(exc, "code", "unknown"),
        getattr(exc, "status", "unknown"),
        getattr(exc, "message", str(exc)),
        getattr(exc, "details", None),
    )


class GeminiClient:
    """Wraps `google-genai` Interactions API calls with MailPilot's error handling conventions."""

    def __init__(self) -> None:
        self._client: genai.Client | None = None

    def _get_client(self) -> genai.Client:
        if not settings.gemini_api_key:
            raise MissingAPIKeyError()
        if self._client is None:
            # Passing api_key explicitly (rather than relying on the
            # GEMINI_API_KEY env var auto-detection) keeps behavior
            # identical whether this runs locally, in Docker, or on Render.
            self._client = genai.Client(api_key=settings.gemini_api_key)
        return self._client

    async def generate_text(self, prompt: str, temperature: float = 0.7) -> str:
        """Send a prompt to Gemini via the Interactions API and return the text response."""

        client = self._get_client()

        try:
            interaction = await asyncio.wait_for(
                asyncio.to_thread(
                    client.interactions.create,
                    model=settings.gemini_model,
                    input=prompt,
                    generation_config={"temperature": temperature},
                    store=False,  # stateless: MailPilot doesn't use previous_interaction_id
                ),
                timeout=settings.gemini_timeout_seconds,
            )
        except asyncio.TimeoutError as exc:
            logger.error("Gemini request timed out after %ss", settings.gemini_timeout_seconds)
            raise GeminiTimeoutError() from exc
        except genai_errors.ClientError as exc:
            _log_api_error(exc, "generate_text")
            if getattr(exc, "code", None) == 429:
                raise GeminiRateLimitError() from exc
            if getattr(exc, "code", None) in (401, 403):
                # Auth/permission failure: this is the one to watch for AQ-key
                # or account-level issues. The real reason is in the log line
                # above (status/message), even though the caller only sees
                # a generic "unavailable" message.
                raise GeminiUnavailableError(
                    "AI service rejected our credentials. This is a server-side "
                    "configuration issue, not something you did — please try "
                    "again shortly or contact the site owner."
                ) from exc
            raise GeminiUnavailableError() from exc
        except genai_errors.ServerError as exc:
            _log_api_error(exc, "generate_text")
            raise GeminiUnavailableError() from exc
        except genai_errors.APIError as exc:
            _log_api_error(exc, "generate_text")
            raise GeminiUnavailableError() from exc
        except Exception as exc:  # noqa: BLE001 - translate any unexpected failure
            logger.exception("Unexpected error calling Gemini")
            raise GeminiUnavailableError() from exc

        text = getattr(interaction, "output_text", None)
        if not text or not text.strip():
            logger.error("Gemini returned an empty response (interaction id=%s)", getattr(interaction, "id", "n/a"))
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
