"""
Centralized application configuration.

Loads settings from environment variables / a `.env` file using
pydantic-settings. Import `settings` anywhere in the app instead of
calling `os.getenv` directly, so all configuration stays in one place
and is validated on startup.
"""

from functools import lru_cache
from typing import List

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings, populated from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # --- Gemini AI ---
    gemini_api_key: str = Field(default="", description="Google Gemini API key")
    # gemini-2.0-flash was retired by Google on June 1, 2026. gemini-2.5-flash
    # is Google's own recommended replacement and is confirmed supported by
    # the Interactions API. If you want the newest generation instead, use
    # "gemini-3.5-flash" (higher cost, no announced shutdown date as of writing).
    gemini_model: str = Field(default="gemini-2.5-flash", description="Gemini model name")
    gemini_timeout_seconds: int = Field(default=30, description="Timeout for Gemini requests")

    # --- App ---
    app_env: str = Field(default="development")
    log_level: str = Field(default="INFO")

    # --- CORS ---
    allowed_origins: str = Field(default="http://localhost:5173,http://localhost:3000")

    @property
    def cors_origins(self) -> List[str]:
        """Parse the comma-separated ALLOWED_ORIGINS string into a list."""
        return [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]

    @field_validator("gemini_api_key")
    @classmethod
    def warn_if_missing_key(cls, value: str) -> str:
        # We don't raise here so the app can still boot (e.g. for docs/testing)
        # but every AI-calling endpoint will validate this before use.
        return value

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance (loaded once per process)."""
    return Settings()


settings = get_settings()
