"""
MailPilot AI - Backend Entrypoint

This FastAPI app powers the Gmail Chrome Extension and the React
playground. It exposes AI endpoints (added in later phases) backed by
Google Gemini, plus a health check for uptime monitoring / Render.

Run locally:
    uvicorn app.main:app --reload --port 8000
"""

import logging

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.routers import analysis, reply
from app.utils.exceptions import MailPilotError

# ----------------------------------------------------------------------
# Logging
# ----------------------------------------------------------------------

logging.basicConfig(
    level=getattr(logging, settings.log_level.upper(), logging.INFO),
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("mailpilot")

# ----------------------------------------------------------------------
# App instance
# ----------------------------------------------------------------------

app = FastAPI(
    title="MailPilot AI",
    description="AI-powered Gmail Copilot backend — reply generation, "
    "drafting improvements, summarization, translation, and reasoning, "
    "powered by Google Gemini.",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ----------------------------------------------------------------------
# CORS
# ----------------------------------------------------------------------
# The Chrome extension calls this API from a `chrome-extension://<id>`
# origin, and the React playground calls it from its own domain. Both
# must be present in ALLOWED_ORIGINS (see .env.example).

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


# ----------------------------------------------------------------------
# Global exception handlers
# ----------------------------------------------------------------------
# Every service-layer error is raised as a `MailPilotError` subclass
# (see app/utils/exceptions.py). This handler turns any of them into a
# consistent, friendly JSON payload instead of a raw 500 traceback.

@app.exception_handler(MailPilotError)
async def mailpilot_error_handler(request: Request, exc: MailPilotError) -> JSONResponse:
    logger.warning("MailPilotError on %s %s: %s", request.method, request.url.path, exc.message)
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": True, "message": exc.message, "status_code": exc.status_code},
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": True,
            "message": "Something went wrong on our end. Please try again.",
            "status_code": 500,
        },
    )


# ----------------------------------------------------------------------
# Health check
# ----------------------------------------------------------------------

@app.get("/", tags=["Health"])
async def root() -> dict:
    """Basic liveness check — used by Render and for quick sanity checks."""
    return {
        "service": "MailPilot AI Backend",
        "status": "running",
        "env": settings.app_env,
    }


@app.get("/health", tags=["Health"])
async def health() -> dict:
    """Readiness check — also reports whether a Gemini API key is configured."""
    try:
        from importlib.metadata import version as _pkg_version

        sdk_version = _pkg_version("google-genai")
    except Exception:  # noqa: BLE001 - never let a version lookup break /health
        sdk_version = "unknown"

    return {
        "status": "ok",
        "gemini_configured": bool(settings.gemini_api_key),
        "model": settings.gemini_model,
        "google_genai_sdk_version": sdk_version,
    }


# ----------------------------------------------------------------------
# Routers
# ----------------------------------------------------------------------

app.include_router(reply.router, prefix="/api", tags=["Reply"])
app.include_router(analysis.router, prefix="/api", tags=["Analysis"])
