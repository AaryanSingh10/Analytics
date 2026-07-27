"""
Prompt templates for the summarize, explain, and translate features.
"""

from app.models.schemas import Language

LANGUAGE_NAMES = {
    Language.HINDI: "Hindi",
    Language.FRENCH: "French",
    Language.GERMAN: "German",
    Language.SPANISH: "Spanish",
}


def build_summarize_prompt(sender: str | None, subject: str | None, body: str) -> str:
    """Prompt for /summarize — must return strict JSON so the API can parse it."""

    return f"""You are an expert email analyst. Read the email below and summarize it.

Sender: {sender or "Unknown"}
Subject: {subject or "(no subject)"}

Email:
\"\"\"
{body}
\"\"\"

Respond with ONLY a valid JSON object (no markdown, no code fences, no commentary) matching exactly this shape:
{{
  "summary": "A 1-2 sentence plain-language summary of the email.",
  "important_points": ["short bullet point", "short bullet point"],
  "action_items": ["specific action the recipient needs to take, if any"]
}}

Rules:
- If there are no clear action items, return an empty array for "action_items".
- Do not invent points not supported by the email text.
- Keep each bullet under 20 words.
- Output raw JSON only — it must be parseable by json.loads with no post-processing.
"""


def build_explain_prompt(sender: str | None, subject: str | None, body: str, reply: str) -> str:
    """Prompt for /explain — must return strict JSON explaining the AI's reasoning."""

    return f"""You are an expert communication coach. Analyze the original email and the drafted reply below, and explain the reasoning behind the reply.

Sender: {sender or "Unknown"}
Subject: {subject or "(no subject)"}

Original email:
\"\"\"
{body}
\"\"\"

Drafted reply:
\"\"\"
{reply}
\"\"\"

Respond with ONLY a valid JSON object (no markdown, no code fences, no commentary) matching exactly this shape:
{{
  "detected_tone": "The tone detected in the ORIGINAL email (e.g. urgent, casual, frustrated, neutral).",
  "intent": "What the sender of the original email most likely wants from the recipient.",
  "reasoning": "A short explanation of why the reply is structured and worded the way it is.",
  "response_strategy": "The overall strategy the reply takes (e.g. acknowledge-then-clarify, decline-with-alternative, confirm-and-schedule)."
}}

Rules:
- Each field should be 1-2 concise sentences.
- Base the analysis only on the text provided — do not invent context.
- Output raw JSON only — it must be parseable by json.loads with no post-processing.
"""


def build_translate_prompt(text: str, target_language: Language) -> str:
    """Prompt for /translate."""

    lang_name = LANGUAGE_NAMES[target_language]
    return f"""Translate the following email text into {lang_name}. Preserve the tone, meaning, and formatting (paragraph breaks). Do not translate names, email addresses, or links.

Text to translate:
\"\"\"
{text}
\"\"\"

Rules:
- Output ONLY the translated text.
- No markdown, no code fences, no explanations, no quotation marks around the output.
- Keep it natural and fluent in {lang_name}, not a literal word-for-word translation.
"""
