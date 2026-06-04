from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException

from app.models import DeviceCommand, DeviceStatus
from app.services.websocket import broadcast

router = APIRouter(prefix="/api/devices", tags=["devices"])

devices: dict[str, DeviceStatus] = {
    "fan": DeviceStatus(device_id="fan", name="通风风机", status="off"),
    "sunshade": DeviceStatus(device_id="sunshade", name="遮阳帘", status="off"),
    "irrigation": DeviceStatus(device_id="irrigation", name="灌溉系统", status="off"),
}


@router.get("/")
async def list_devices():
    return list(devices.values())


@router.get("/{device_id}")
async def get_device(device_id: str):
    if device_id not in devices:
        raise HTTPException(status_code=404, detail="设备不存在")
    return devices[device_id]


@router.post("/{device_id}/control")
async def control_device(device_id: str, command: DeviceCommand):
    if device_id not in devices:
        raise HTTPException(status_code=404, detail="设备不存在")
    if command.action not in ("on", "off"):
        raise HTTPException(status_code=400, detail="无效操作，仅支持 on/off")

    devices[device_id].status = command.action
    devices[device_id].updated_at = datetime.now(timezone.utc)

    await broadcast({
        "type": "device_status",
        "data": devices[device_id].model_dump(mode="json"),
    })

    return {"status": "ok", "device": devices[device_id].model_dump(mode="json")}
