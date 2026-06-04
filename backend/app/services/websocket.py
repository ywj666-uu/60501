import asyncio
from typing import Set

from fastapi import WebSocket

active_connections: Set[WebSocket] = set()
_lock = asyncio.Lock()


async def connect(websocket: WebSocket):
    await websocket.accept()
    async with _lock:
        active_connections.add(websocket)


async def disconnect(websocket: WebSocket):
    async with _lock:
        active_connections.discard(websocket)


async def broadcast(message: dict):
    async with _lock:
        stale = set()
        for ws in active_connections:
            try:
                await ws.send_json(message)
            except Exception:
                stale.add(ws)
        active_connections.difference_update(stale)
