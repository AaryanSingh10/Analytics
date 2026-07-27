"""
Custom exception types used across MailPilot AI's backend.

Using typed exceptions (instead of raising raw HTTPException everywhere)
keeps business logic in `services/` decoupled from FastAPI, and lets the
global exception handlers in `main.py` translate them into consistent,
friendly JSON error responses.
"""


class MailPilotError(Exception):
    """Base class for all MailPilot AI application errors."""

    def __init__(self, message: str, status_code: int = 500):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class EmptyEmailError(MailPilotError):
    """Raised when the incoming email body/content is empty or whitespace-only."""

    def __init__(self, message: str = "Email content is empty. Please provide the email text."):
        super().__init__(message, status_code=400)


class MissingFieldError(MailPilotError):
    """Raised when a required field is missing from the request."""

    def __init__(self, field_name: str):
        super().__init__(f"Missing required field: '{field_name}'.", status_code=400)


class GeminiUnavailableError(MailPilotError):
    """Raised when the Gemini API cannot be reached or fails unexpectedly."""

    def __init__(self, message: str = "AI service is temporarily unavailable. Please try again shortly."):
        super().__init__(message, status_code=503)


class GeminiTimeoutError(MailPilotError):
    """Raised when a Gemini request takes too long to respond."""

    def __init__(self, message: str = "The AI is taking too long to respond. Please try again."):
        super().__init__(message, status_code=504)


class GeminiRateLimitError(MailPilotError):
    """Raised when Gemini's rate limit has been exceeded."""

    def __init__(self, message: str = "Rate limit exceeded. Please wait a moment and try again."):
        super().__init__(message, status_code=429)


class InvalidAIResponseError(MailPilotError):
    """Raised when Gemini returns an empty or malformed response."""

    def __init__(self, message: str = "AI returned an invalid response. Please try again."):
        super().__init__(message, status_code=502)


class MissingAPIKeyError(MailPilotError):
    """Raised when the server has no Gemini API key configured."""

    def __init__(self, message: str = "Server is missing an AI configuration. Contact the administrator."):
        super().__init__(message, status_code=500)
