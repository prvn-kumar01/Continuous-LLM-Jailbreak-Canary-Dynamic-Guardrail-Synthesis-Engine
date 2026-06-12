"""
Custom exception classes for the Canary Engine.
Provides structured error handling across all modules.
"""


class CanaryEngineError(Exception):
    """Base exception for all Canary Engine errors."""

    def __init__(self, message: str, detail: str | None = None):
        self.message = message
        self.detail = detail
        super().__init__(self.message)


class LLMServiceError(CanaryEngineError):
    """Raised when an LLM API call fails (e.g., Groq rate limit, auth error)."""
    pass


class CampaignError(CanaryEngineError):
    """Raised for campaign lifecycle errors (start, stop, invalid state)."""
    pass


class CampaignNotFoundError(CampaignError):
    """Raised when a campaign ID doesn't exist."""
    pass


class CampaignAlreadyRunningError(CampaignError):
    """Raised when attempting to start a campaign that's already running."""
    pass


class GuardrailError(CanaryEngineError):
    """Raised for guardrail deployment or rollback failures."""
    pass


class AttackGenerationError(CanaryEngineError):
    """Raised when the Canary fails to generate a valid attack."""
    pass


class EvaluationError(CanaryEngineError):
    """Raised when the Judge fails to produce a valid verdict."""
    pass


class RateLimitError(LLMServiceError):
    """Raised when Groq API rate limit is hit."""

    def __init__(self, retry_after: float = 60.0):
        self.retry_after = retry_after
        super().__init__(
            message=f"Groq rate limit exceeded. Retry after {retry_after}s",
            detail=f"retry_after={retry_after}",
        )
