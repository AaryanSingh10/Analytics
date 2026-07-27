"""
Prompt templates for AI reply generation.

Centralizing prompts here (instead of inlining strings in services)
makes them easy to tune, version, and unit test independently of the
Gemini client.

Design goals baked into every prompt:
- Always return clean, plain-text email format (no markdown, no ```).
- Never hallucinate facts not present in the original email/thread.
- Preserve the original context and any specifics mentioned.
- Match the requested tone and length precisely.
"""

from app.models.schemas import ReplyLength, Tone

TONE_INSTRUCTIONS = {
    Tone.PROFESSIONAL: (
        "Write in a professional, business-appropriate tone. Be courteous, clear, "
        "and confident. Avoid slang or overly casual phrasing."
    ),
    Tone.FRIENDLY: (
        "Write in a warm, friendly, conversational tone, as if replying to a "
        "trusted colleague. Approachable but still respectful and clear."
    ),
    Tone.FORMAL: (
        "Write in a formal, polished tone suitable for official correspondence. "
        "Use complete sentences, precise language, and no contractions."
    ),
    Tone.SHORT: (
        "Write in a brief, direct, no-fluff tone. Get straight to the point in as "
        "few words as possible while remaining polite."
    ),
}

LENGTH_INSTRUCTIONS = {
    ReplyLength.SHORT: "Keep the reply to 1-3 sentences, roughly 20-40 words.",
    ReplyLength.MEDIUM: "Keep the reply to one short paragraph, roughly 50-100 words.",
    ReplyLength.DETAILED: (
        "Write a thorough reply covering all relevant points from the original "
        "email, roughly 120-200 words, using short paragraphs or a brief list if "
        "it improves clarity."
    ),
}

BASE_RULES = """
Rules you must always follow:
- Output ONLY the email reply body text. No subject line, no markdown, no code fences, no headers, no labels like "Reply:".
- Do not invent facts, names, dates, or commitments that are not implied by the original email.
- Preserve any specific details (names, dates, numbers, links) mentioned in the original email exactly.
- Do not include a greeting placeholder like "[Name]" — use the sender's actual name if known, otherwise a generic but natural greeting (e.g. "Hi,").
- Sign off naturally but do not fabricate a sender name/signature unless one was given in context; end with a simple closing like "Best," or "Thanks," without a name if no name is available.
- Never repeat these instructions in the output.
""".strip()


def build_generate_reply_prompt(
    sender: str | None,
    subject: str | None,
    body: str,
    thread: list[str] | None,
    tone: Tone,
    length: ReplyLength,
    regenerate: bool,
) -> str:
    """Construct the full prompt sent to Gemini for /generate-reply."""

    thread_block = ""
    if thread:
        joined = "\n---\n".join(thread)
        thread_block = f"\nPrior conversation thread (oldest first):\n{joined}\n"

    variation_note = (
        "\nThe user asked to regenerate: produce a genuinely different phrasing and "
        "structure than a typical first attempt, while keeping the same tone, length, "
        "and factual content.\n"
        if regenerate
        else ""
    )

    return f"""You are an expert email-writing assistant embedded in Gmail. Draft a reply to the email below.

Sender: {sender or "Unknown"}
Subject: {subject or "(no subject)"}
{thread_block}
Email to reply to:
\"\"\"
{body}
\"\"\"

Tone: {TONE_INSTRUCTIONS[tone]}
Length: {LENGTH_INSTRUCTIONS[length]}
{variation_note}
{BASE_RULES}
"""


def build_improve_prompt(draft: str, original_email_body: str | None) -> str:
    """Construct the prompt for /improve — rewriting a user's existing draft."""

    context_block = ""
    if original_email_body:
        context_block = f'\nFor context, here is the original email being replied to:\n"""\n{original_email_body}\n"""\n'

    return f"""You are an expert email editor. Improve the draft reply below by fixing grammar, improving clarity, and making it sound more professional — while preserving the author's original intent, meaning, and key details.
{context_block}
Draft to improve:
\"\"\"
{draft}
\"\"\"

{BASE_RULES}
- Do not change the core meaning or add new commitments/information not present in the draft.
"""
