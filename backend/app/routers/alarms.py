from fastapi import APIRouter

from app.services.alarm_service import get_alarm_history

router = APIRouter(prefix="/api/alarms", tags=["alarms"])


@router.get("/")
async def list_alarms(limit: int = 50):
    return get_alarm_history(limit)
