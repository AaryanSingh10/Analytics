"""
Router: reply generation and draft improvement.

Endpoints:
    POST /generate-reply
    POST /improve
"""

from fastapi import APIRouter

from app.models.schemas import (
    GenerateReplyRequest,
    GenerateReplyResponse,
    ImproveRequest,
    ImproveResponse,
)
from app.services.reply_service import generate_reply, improve_draft

router = APIRouter()


@router.post("/generate-reply", response_model=GenerateReplyResponse)
async def generate_reply_endpoint(request: GenerateReplyRequest) -> GenerateReplyResponse:
    """Generate an AI email reply matching the requested tone and length."""

    reply_text = await generate_reply(request)
    return GenerateReplyResponse(reply=reply_text, tone=request.tone, length=request.length)


@router.post("/improve", response_model=ImproveResponse)
async def improve_endpoint(request: ImproveRequest) -> ImproveResponse:
    """Improve an existing user-written draft reply."""

    improved = await improve_draft(draft=request.draft, email=request.email)
    return ImproveResponse(improved_draft=improved)
