"""
WebSocket connection manager for real-time campaign updates.
Supports per-campaign channels so clients only receive events they subscribed to.
"""

import asyncio
from loguru import logger
from fastapi import WebSocket
from typing import Optional


class WebSocketManager:
    """Manages WebSocket connections and broadcasts events per campaign."""

    def __init__(self):
        # campaign_id -> set of connected websockets
        self._connections: dict[str, set[WebSocket]] = {}
        # Global listeners (receive ALL events)
        self._global_connections: set[WebSocket] = set()
        self._lock = asyncio.Lock()

    async def connect(self, websocket: WebSocket, campaign_id: Optional[str] = None) -> None:
        """Accept a WebSocket connection and register it."""
        await websocket.accept()

        async with self._lock:
            if campaign_id:
                if campaign_id not in self._connections:
                    self._connections[campaign_id] = set()
                self._connections[campaign_id].add(websocket)
                logger.info(f"[WS] Client connected to campaign {campaign_id}")
            else:
                self._global_connections.add(websocket)
                logger.info("[WS] Client connected globally")

    async def disconnect(self, websocket: WebSocket, campaign_id: Optional[str] = None) -> None:
        """Remove a WebSocket connection."""
        async with self._lock:
            if campaign_id and campaign_id in self._connections:
                self._connections[campaign_id].discard(websocket)
                if not self._connections[campaign_id]:
                    del self._connections[campaign_id]
            self._global_connections.discard(websocket)
        logger.info(f"[WS] Client disconnected")

    async def broadcast(self, campaign_id: str, message: str) -> None:
        """Broadcast a message to all clients subscribed to a campaign + global listeners."""
        targets = set()

        async with self._lock:
            if campaign_id in self._connections:
                targets.update(self._connections[campaign_id])
            targets.update(self._global_connections)

        disconnected = []
        for ws in targets:
            try:
                await ws.send_text(message)
            except Exception:
                disconnected.append(ws)

        # Clean up disconnected clients
        if disconnected:
            async with self._lock:
                for ws in disconnected:
                    if campaign_id in self._connections:
                        self._connections[campaign_id].discard(ws)
                    self._global_connections.discard(ws)

    @property
    def active_connections(self) -> int:
        """Total number of active connections."""
        total = len(self._global_connections)
        for conns in self._connections.values():
            total += len(conns)
        return total


# ── Singleton ────────────────────────────────────────────────

_ws_manager: WebSocketManager | None = None


def get_ws_manager() -> WebSocketManager:
    """Get the global WebSocket manager singleton."""
    global _ws_manager
    if _ws_manager is None:
        _ws_manager = WebSocketManager()
    return _ws_manager
