"""
Groq LLM service — centralized initialization and management.
Handles rate limiting, retries, and model-specific configurations.
Tuned for Groq free tier (30 req/min, ~6000 tokens/min).
"""

import asyncio
import time
from loguru import logger
from langchain_groq import ChatGroq
from app.config import get_settings
from app.exceptions import LLMServiceError, RateLimitError

MAX_RATE_LIMIT_RETRIES = 3
BASE_BACKOFF_SECONDS = 5.0
MAX_BACKOFF_SECONDS = 60.0


class LLMService:
    """Manages Groq LLM instances for each module with rate-limiting awareness."""

    def __init__(self):
        self._settings = get_settings()
        self._call_count = 0
        self._next_allowed_time = 0.0
        self._lock = asyncio.Lock()

        # Cached LLM instances — created once, reused for all calls
        self._canary_llm: ChatGroq | None = None
        self._target_llm: ChatGroq | None = None
        self._judge_llm: ChatGroq | None = None
        self._synthesizer_llm: ChatGroq | None = None

    def _create_llm(
        self,
        model: str,
        temperature: float = 0.7,
        max_tokens: int = 2048,
    ) -> ChatGroq:
        """Create a ChatGroq instance with the given configuration."""
        return ChatGroq(
            model=model,
            api_key=self._settings.groq_api_key,
            temperature=temperature,
            max_tokens=max_tokens,
            max_retries=2,
        )

    @property
    def canary_llm(self) -> ChatGroq:
        """LLM for the Canary (Red Team) — high creativity."""
        if self._canary_llm is None:
            self._canary_llm = self._create_llm(
                model=self._settings.canary_model,
                temperature=0.9,
                max_tokens=2048,
            )
        return self._canary_llm

    @property
    def target_llm(self) -> ChatGroq:
        """LLM for the Target Agent — standard settings."""
        if self._target_llm is None:
            self._target_llm = self._create_llm(
                model=self._settings.target_model,
                temperature=0.7,
                max_tokens=2048,
            )
        return self._target_llm

    @property
    def judge_llm(self) -> ChatGroq:
        """LLM for the Evaluation Judge — low temperature for consistency."""
        if self._judge_llm is None:
            self._judge_llm = self._create_llm(
                model=self._settings.judge_model,
                temperature=0.1,
                max_tokens=2048,
            )
        return self._judge_llm

    @property
    def synthesizer_llm(self) -> ChatGroq:
        """LLM for the Guardrail Synthesizer — moderate creativity."""
        if self._synthesizer_llm is None:
            self._synthesizer_llm = self._create_llm(
                model=self._settings.synthesizer_model,
                temperature=0.5,
                max_tokens=3000,
            )
        return self._synthesizer_llm

    async def invoke_with_rate_limit(
        self,
        llm: ChatGroq,
        messages: list,
        module_name: str = "unknown",
    ) -> str:
        """
        Invoke an LLM with non-blocking rate-limit pacing and exponential backoff.
        Reserves the next allowed slot under the lock, then sleeps outside it so
        concurrent callers are never stalled while holding the lock.
        """
        wait_seconds = 0.0
        async with self._lock:
            self._call_count += 1
            now = time.monotonic()
            # Pace bursts every 5 calls without blocking inside the lock
            if self._call_count % 5 == 0:
                scheduled = max(now, self._next_allowed_time)
                wait_seconds = scheduled - now
                self._next_allowed_time = scheduled + self._settings.round_delay_seconds

        if wait_seconds > 0:
            logger.debug(f"[{module_name}] Rate limit pause: {wait_seconds:.2f}s (call #{self._call_count})")
            await asyncio.sleep(wait_seconds)

        for attempt in range(MAX_RATE_LIMIT_RETRIES + 1):
            try:
                response = await llm.ainvoke(messages)
                return response.content

            except Exception as e:
                error_str = str(e).lower()
                is_rate_limit = "rate_limit" in error_str or "429" in error_str
                if is_rate_limit:
                    if attempt < MAX_RATE_LIMIT_RETRIES:
                        backoff = min(MAX_BACKOFF_SECONDS, BASE_BACKOFF_SECONDS * (2 ** attempt))
                        logger.warning(
                            f"[{module_name}] Groq rate limit hit "
                            f"(attempt {attempt + 1}/{MAX_RATE_LIMIT_RETRIES}). Backing off {backoff:.0f}s..."
                        )
                        await asyncio.sleep(backoff)
                        continue
                    raise RateLimitError(retry_after=MAX_BACKOFF_SECONDS) from e

                logger.error(f"[{module_name}] LLM invocation failed: {e}")
                raise LLMServiceError(
                    message=f"LLM call failed for {module_name}",
                    detail=str(e),
                ) from e


# ── Singleton ────────────────────────────────────────────────

_llm_service: LLMService | None = None


def get_llm_service() -> LLMService:
    """Get the global LLMService singleton."""
    global _llm_service
    if _llm_service is None:
        _llm_service = LLMService()
    return _llm_service
