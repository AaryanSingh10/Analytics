"""
Pydantic schemas shared across MailPilot AI's API routers.

These define the exact request/response contracts for the Chrome
extension, the React playground, and any future client. Keeping them
in one module avoids drift between endpoints.
"""

from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field, field_validator


# ----------------------------------------------------------------------
# Enums
# ----------------------------------------------------------------------

class Tone(str, Enum):
    PROFESSIONAL = "professional"
    FRIENDLY = "friendly"
    FORMAL = "formal"
    SHORT = "short"


class ReplyLength(str, Enum):
    SHORT = "short"
    MEDIUM = "medium"
    DETAILED = "detailed"


class Language(str, Enum):
    HINDI = "hindi"
    FRENCH = "french"
    GERMAN = "german"
    SPANISH = "spanish"


# ----------------------------------------------------------------------
# Shared building blocks
# ----------------------------------------------------------------------

class EmailContext(BaseModel):
    """Represents the Gmail thread/email data extracted by the extension."""

    sender: Optional[str] = Field(default=None, description="Name/email of the sender")
    subject: Optional[str] = Field(default=None, description="Email subject line")
    body: str = Field(..., description="The email body text to act on")
    thread: Optional[List[str]] = Field(
        default=None, description="Prior messages in the conversation thread, oldest first"
    )

    @field_validator("body")
    @classmethod
    def body_must_not_be_blank(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("Email body must not be empty.")
        return value


# ----------------------------------------------------------------------
# /generate-reply
# ----------------------------------------------------------------------

class GenerateReplyRequest(BaseModel):
    email: EmailContext
    tone: Tone = Field(default=Tone.PROFESSIONAL)
    length: ReplyLength = Field(default=ReplyLength.MEDIUM)
    regenerate: bool = Field(
        default=False, description="True if this is a 'regenerate' request (asks AI for a fresh variation)"
    )


class GenerateReplyResponse(BaseModel):
    reply: str
    tone: Tone
    length: ReplyLength


# ----------------------------------------------------------------------
# /improve
# ----------------------------------------------------------------------

class ImproveRequest(BaseModel):
    draft: str = Field(..., min_length=1, description="The user's existing draft reply")
    email: Optional[EmailContext] = Field(
        default=None, description="Original email for context, if available"
    )

    @field_validator("draft")
    @classmethod
    def draft_must_not_be_blank(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("Draft must not be empty.")
        return value


class ImproveResponse(BaseModel):
    improved_draft: str


# ----------------------------------------------------------------------
# /summarize
# ----------------------------------------------------------------------

class SummarizeRequest(BaseModel):
    email: EmailContext


class SummarizeResponse(BaseModel):
    summary: str
    important_points: List[str]
    action_items: List[str]


# ----------------------------------------------------------------------
# /explain
# ----------------------------------------------------------------------

class ExplainRequest(BaseModel):
    email: EmailContext
    reply: str = Field(..., min_length=1, description="The generated reply to explain")


class ExplainResponse(BaseModel):
    detected_tone: str
    intent: str
    reasoning: str
    response_strategy: str


# ----------------------------------------------------------------------
# /translate
# ----------------------------------------------------------------------

class TranslateRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Text to translate (typically a generated reply)")
    target_language: Language


class TranslateResponse(BaseModel):
    translated_text: str
    target_language: Language


# ----------------------------------------------------------------------
# Generic error envelope
# ----------------------------------------------------------------------

class ErrorResponse(BaseModel):
    error: bool = True
    message: str
    status_code: int
