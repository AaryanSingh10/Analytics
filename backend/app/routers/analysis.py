"""
Router: email analysis features.

Endpoints:
    POST /summarize
    POST /explain
    POST /translate
"""

from fastapi import APIRouter

from app.models.schemas import (
    ExplainRequest,
    ExplainResponse,
    SummarizeRequest,
    SummarizeResponse,
    TranslateRequest,
    TranslateResponse,
)
from app.services.analysis_service import explain_reply, summarize_email, translate_text

router = APIRouter()


@router.post("/summarize", response_model=SummarizeResponse)
async def summarize_endpoint(request: SummarizeRequest) -> SummarizeResponse:
    """Summarize an email into a short summary, key points, and action items."""

    result = await summarize_email(request.email)
    return SummarizeResponse(**result)


@router.post("/explain", response_model=ExplainResponse)
async def explain_endpoint(request: ExplainRequest) -> ExplainResponse:
    """Explain the detected tone, intent, reasoning, and strategy behind a reply."""

    result = await explain_reply(email=request.email, reply=request.reply)
    return ExplainResponse(**result)


@router.post("/translate", response_model=TranslateResponse)
async def translate_endpoint(request: TranslateRequest) -> TranslateResponse:
    """Translate text (typically a generated reply) into the target language."""

    translated = await translate_text(text=request.text, target_language=request.target_language)
    return TranslateResponse(translated_text=translated, target_language=request.target_language)
