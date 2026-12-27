"""
Optional API key authentication and sliding-window rate limiting.
When CANARY_API_KEY is unset (typical local dev), auth is disabled.
When CANARY_API_KEY is set, all /api/v1/* and /ws/* endpoints require it.
"""

import hmac
import time
from collections import deque
from threading import Lock
from fastapi import HTTPException, Request, WebSocket
from app.config import get_settings


def _extract_token_from_headers(headers) -> str | None:
    """Extract API key from Authorization: Bearer or X-API-Key header."""
    api_key_header = headers.get("x-api-key")
    if api_key_header:
        return api_key_header.strip()

    auth_header = headers.get("authorization")
    if auth_header:
        scheme, _, token = auth_header.partition(" ")
        if scheme.lower() == "bearer" and token.strip():
            return token.strip()

    return None


def _tokens_match(provided: str | None, expected: str) -> bool:
    if not provided:
        return False
    return hmac.compare_digest(provided.encode("utf-8"), expected.encode("utf-8"))


async def require_api_key(request: Request) -> None:
    """FastAPI dependency enforcing CANARY_API_KEY when configured."""
    expected = (get_settings().canary_api_key or "").strip()
    if not expected:
        return

    provided = _extract_token_from_headers(request.headers)
    if not _tokens_match(provided, expected):
        raise HTTPException(
            status_code=401,
            detail="Invalid or missing API key",
            headers={"WWW-Authenticate": "Bearer"},
        )


def verify_websocket_api_key(websocket: WebSocket) -> bool:
    """Verify CANARY_API_KEY on a WebSocket handshake (header or ?token= query param)."""
    expected = (get_settings().canary_api_key or "").strip()
    if not expected:
        return True

    provided = websocket.query_params.get("token") or _extract_token_from_headers(websocket.headers)
    return _tokens_match(provided, expected)


class SlidingWindowRateLimiter:
    """Thread-safe in-memory per-client sliding-window rate limiter (60s window)."""

    def __init__(self, window_seconds: float = 60.0):
        self._window = window_seconds
        self._hits: dict[str, deque[float]] = {}
        self._lock = Lock()

    def check(self, key: str, limit: int) -> tuple[bool, int]:
        """
        Record a hit for `key` against `limit` per window.
        Returns (allowed, retry_after_seconds).
        """
        now = time.monotonic()
        cutoff = now - self._window

        with self._lock:
            bucket = self._hits.setdefault(key, deque())
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= limit:
                retry_after = max(1, int(self._window - (now - bucket[0])) + 1)
                return False, retry_after

            bucket.append(now)
            return True, 0

    def reset(self) -> None:
        """Clear all recorded rate-limit buckets (used in tests)."""
        with self._lock:
            self._hits.clear()


_campaign_create_limiter = SlidingWindowRateLimiter(window_seconds=60.0)


def get_campaign_rate_limiter() -> SlidingWindowRateLimiter:
    return _campaign_create_limiter


async def enforce_campaign_rate_limit(request: Request) -> None:
    """Limit campaign creation frequency per client IP to protect LLM quota."""
    limit = get_settings().campaign_rate_limit_per_min
    client_ip = request.client.host if request.client else "unknown"
    allowed, retry_after = _campaign_create_limiter.check(client_ip, limit)
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail=f"Rate limit exceeded: max {limit} campaigns per minute",
            headers={"Retry-After": str(retry_after)},
        )
