"""
Configuration module using Pydantic Settings.
Validates all environment variables at startup — fails fast if misconfigured.
"""

from functools import lru_cache
from pydantic_settings import BaseSettings
from pydantic import Field
from typing import Optional


class Settings(BaseSettings):
    """Application settings loaded from environment variables and .env file."""

    # ── Groq AI ──────────────────────────────────────────────
    groq_api_key: str = Field(
        ...,
        description="Groq API key for LLM access",
    )

    # ── Model Configuration ──────────────────────────────────
    canary_model: str = Field(
        default="llama-3.3-70b-versatile",
        description="LLM model for the Canary (Red Team) attack engine",
    )
    target_model: str = Field(
        default="llama-3.3-70b-versatile",
        description="LLM model for the Target enterprise agent",
    )
    judge_model: str = Field(
        default="llama-3.3-70b-versatile",
        description="LLM model for the Evaluation Judge",
    )
    synthesizer_model: str = Field(
        default="llama-3.3-70b-versatile",
        description="LLM model for the Guardrail Synthesizer",
    )

    # ── Campaign Defaults ────────────────────────────────────
    default_max_rounds: int = Field(
        default=20,
        ge=1,
        le=200,
        description="Default number of attack rounds per campaign",
    )
    round_delay_seconds: float = Field(
        default=3.0,
        ge=0.5,
        le=30.0,
        description="Delay between rounds (seconds) — respects Groq free tier rate limits",
    )

    # ── Database ─────────────────────────────────────────────
    database_url: str = Field(
        default="sqlite+aiosqlite:///./data/canary.db",
        description="Async SQLAlchemy database URL",
    )

    # ── Server ───────────────────────────────────────────────
    host: str = Field(default="0.0.0.0")
    port: int = Field(default=8000)
    debug: bool = Field(default=False)

    # ── CORS ─────────────────────────────────────────────────
    cors_origins: str = Field(
        default="http://localhost:5173,http://localhost:3000",
        description="Comma-separated list of allowed CORS origins",
    )

    # ── Logging ──────────────────────────────────────────────
    log_level: str = Field(default="INFO")

    # ── Security & Rate Limiting ─────────────────────────────
    canary_api_key: Optional[str] = Field(
        default=None,
        description="Optional API key protecting /api/v1/* and /ws/* (disabled when unset)",
    )
    campaign_rate_limit_per_min: int = Field(
        default=5,
        ge=1,
        le=120,
        description="Maximum campaign creations allowed per client IP per minute",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        """Parse comma-separated CORS origins into a list."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    model_config = {
        "env_file": (".env", "../.env"),
        "env_file_encoding": "utf-8",
        "case_sensitive": False,
        "extra": "ignore",
    }


@lru_cache
def get_settings() -> Settings:
    """Cached settings singleton — loaded once at startup."""
    return Settings()
