"""
Service layer for reply generation and draft improvement.

Routers call these functions; these functions build prompts and talk
to Gemini. Keeping this logic out of the router keeps endpoints thin
and makes the logic independently testable.
"""

from app.models.schemas import EmailContext, GenerateReplyRequest, ReplyLength, Tone
from app.prompts.reply_prompts import build_generate_reply_prompt, build_improve_prompt
from app.services.gemini_client import gemini_client
from app.utils.exceptions import EmptyEmailError


async def generate_reply(request: GenerateReplyRequest) -> str:
    """Generate an email reply for the given email context, tone, and length."""

    if not request.email.body.strip():
        raise EmptyEmailError()

    prompt = build_generate_reply_prompt(
        sender=request.email.sender,
        subject=request.email.subject,
        body=request.email.body,
        thread=request.email.thread,
        tone=request.tone,
        length=request.length,
        regenerate=request.regenerate,
    )

    # Slightly higher temperature on regenerate requests so the user gets a
    # genuinely different variation, not a near-duplicate.
    temperature = 0.9 if request.regenerate else 0.7
    reply = await gemini_client.generate_text(prompt, temperature=temperature)
    return reply


async def improve_draft(draft: str, email: EmailContext | None) -> str:
    """Rewrite a user's existing draft for grammar, clarity, and professionalism."""

    if not draft.strip():
        raise EmptyEmailError()

    original_body = email.body if email else None
    prompt = build_improve_prompt(draft=draft, original_email_body=original_body)
    improved = await gemini_client.generate_text(prompt, temperature=0.5)
    return improved
