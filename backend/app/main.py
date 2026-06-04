import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from app.database import close_db
from app.routers import alarms, devices, rules, sensors
from app.services.websocket import connect, disconnect, broadcast
from app.services.cache import get_latest_cache


async def heartbeat_task():
    while True:
        await asyncio.sleep(1)
        cached = get_latest_cache()
        if cached is not None:
            await broadcast({
                "type": "sensor_heartbeat",
                "data": {
                    **cached,
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                },
            })


@asynccontextmanager
async def lifespan(app: FastAPI):
    task = asyncio.create_task(heartbeat_task())
    yield
    task.cancel()
    close_db()


app = FastAPI(title="智慧温室环境调控系统", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(sensors.router)
app.include_router(devices.router)
app.include_router(alarms.router)
app.include_router(rules.router)


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        await disconnect(websocket)


@app.get("/")
async def root():
    return {"message": "智慧温室环境调控系统 API", "docs": "/docs"}
