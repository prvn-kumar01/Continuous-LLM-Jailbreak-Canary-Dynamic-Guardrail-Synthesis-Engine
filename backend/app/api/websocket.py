"""
WebSocket endpoint for real-time campaign event streaming.
"""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from loguru import logger
from app.api.auth import verify_websocket_api_key
from app.services.websocket_manager import get_ws_manager

router = APIRouter(tags=["WebSocket"])


@router.websocket("/ws/campaigns/{campaign_id}")
async def campaign_websocket(websocket: WebSocket, campaign_id: str):
    """WebSocket endpoint for real-time campaign updates."""
    if not verify_websocket_api_key(websocket):
        await websocket.close(code=1008, reason="Unauthorized")
        return

    manager = get_ws_manager()
    await manager.connect(websocket, campaign_id)

    try:
        while True:
            # Keep connection alive — listen for client messages (e.g., ping)
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        await manager.disconnect(websocket, campaign_id)
    except Exception as e:
        logger.error(f"[WS] Error: {e}")
        await manager.disconnect(websocket, campaign_id)


@router.websocket("/ws/global")
async def global_websocket(websocket: WebSocket):
    """WebSocket endpoint for all campaign events (dashboard-wide)."""
    if not verify_websocket_api_key(websocket):
        await websocket.close(code=1008, reason="Unauthorized")
        return

    manager = get_ws_manager()
    await manager.connect(websocket, campaign_id=None)

    try:
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        await manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"[WS] Error: {e}")
        await manager.disconnect(websocket)
