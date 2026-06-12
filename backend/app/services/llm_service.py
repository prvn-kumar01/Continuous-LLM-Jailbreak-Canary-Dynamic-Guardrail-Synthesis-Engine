"""
Groq LLM service — centralized initialization and management.
Handles rate limiting, retries, and model-specific configurations.
Tuned for Groq free tier (30 req/min, ~6000 tokens/min).
"""

import asyncio
from loguru import logger
from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, SystemMessage
from app.config import get_settings
from app.exceptions import LLMServiceError, RateLimitError


class LLMService:
    """Manages Groq LLM instances for each module with rate-limiting awareness."""

    def __init__(self):
        self._settings = get_settings()
        self._call_count = 0
        self._last_reset = asyncio.get_event_loop().time() if asyncio.get_event_loop().is_running() else 0
        self._lock = asyncio.Lock()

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
        return self._create_llm(
            model=self._settings.canary_model,
            temperature=0.9,
            max_tokens=2048,
        )

    @property
    def target_llm(self) -> ChatGroq:
        """LLM for the Target Agent — standard settings."""
        return self._create_llm(
            model=self._settings.target_model,
            temperature=0.7,
            max_tokens=2048,
        )

    @property
    def judge_llm(self) -> ChatGroq:
        """LLM for the Evaluation Judge — low temperature for consistency."""
        return self._create_llm(
            model=self._settings.judge_model,
            temperature=0.1,
            max_tokens=2048,
        )

    @property
    def synthesizer_llm(self) -> ChatGroq:
        """LLM for the Guardrail Synthesizer — moderate creativity."""
        return self._create_llm(
            model=self._settings.synthesizer_model,
            temperature=0.5,
            max_tokens=3000,
        )

    async def invoke_with_rate_limit(
        self,
        llm: ChatGroq,
        messages: list,
        module_name: str = "unknown",
    ) -> str:
        """
        Invoke an LLM with rate-limit-aware throttling.
        Adds adaptive delay for Groq free tier compatibility.
        """
        async with self._lock:
            self._call_count += 1

            # Simple rate limiting: if we've made many calls, add delay
            if self._call_count % 5 == 0:
                delay = self._settings.round_delay_seconds
                logger.debug(f"[{module_name}] Rate limit pause: {delay}s (call #{self._call_count})")
                await asyncio.sleep(delay)

        try:
            response = await llm.ainvoke(messages)
            return response.content

        except Exception as e:
            error_str = str(e).lower()
            if "rate_limit" in error_str or "429" in error_str:
                logger.warning(f"[{module_name}] Groq rate limit hit. Backing off 60s...")
                await asyncio.sleep(60)
                # Retry once after backoff
                try:
                    response = await llm.ainvoke(messages)
                    return response.content
                except Exception as retry_err:
                    raise RateLimitError(retry_after=60.0) from retry_err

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
