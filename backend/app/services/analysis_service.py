"""
Service layer for summarize, explain, and translate features.
"""

from app.models.schemas import EmailContext, Language
from app.prompts.analysis_prompts import (
    build_explain_prompt,
    build_summarize_prompt,
    build_translate_prompt,
)
from app.services.gemini_client import gemini_client
from app.utils.exceptions import EmptyEmailError, InvalidAIResponseError


async def summarize_email(email: EmailContext) -> dict:
    """Summarize an email into a short summary, key points, and action items."""

    if not email.body.strip():
        raise EmptyEmailError()

    prompt = build_summarize_prompt(sender=email.sender, subject=email.subject, body=email.body)
    data = await gemini_client.generate_json(prompt, temperature=0.3)

    _require_keys(data, ["summary", "important_points", "action_items"])
    return {
        "summary": str(data["summary"]).strip(),
        "important_points": [str(p).strip() for p in data.get("important_points", [])],
        "action_items": [str(a).strip() for a in data.get("action_items", [])],
    }


async def explain_reply(email: EmailContext, reply: str) -> dict:
    """Explain the tone, intent, reasoning, and strategy behind a generated reply."""

    if not email.body.strip():
        raise EmptyEmailError()
    if not reply.strip():
        raise EmptyEmailError("Reply text is empty. Generate a reply first before requesting an explanation.")

    prompt = build_explain_prompt(sender=email.sender, subject=email.subject, body=email.body, reply=reply)
    data = await gemini_client.generate_json(prompt, temperature=0.3)

    _require_keys(data, ["detected_tone", "intent", "reasoning", "response_strategy"])
    return {
        "detected_tone": str(data["detected_tone"]).strip(),
        "intent": str(data["intent"]).strip(),
        "reasoning": str(data["reasoning"]).strip(),
        "response_strategy": str(data["response_strategy"]).strip(),
    }


async def translate_text(text: str, target_language: Language) -> str:
    """Translate the given text into the target language."""

    if not text.strip():
        raise EmptyEmailError("Text to translate is empty.")

    prompt = build_translate_prompt(text=text, target_language=target_language)
    translated = await gemini_client.generate_text(prompt, temperature=0.3)
    return translated


def _require_keys(data: dict, keys: list[str]) -> None:
    missing = [k for k in keys if k not in data]
    if missing:
        raise InvalidAIResponseError(
            f"AI response was missing expected fields: {', '.join(missing)}. Please try again."
        )
