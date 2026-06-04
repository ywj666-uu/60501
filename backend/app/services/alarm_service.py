import uuid
from datetime import datetime, timezone

from app.config import settings
from app.models import AlarmEvent, SensorData
from app.services.websocket import broadcast
from app.services.irrigation import is_irrigating

alarm_history: list[AlarmEvent] = []


def _check_threshold(metric: str, value: float, low: float, high: float) -> AlarmEvent | None:
    now = datetime.now(timezone.utc)
    if value < low:
        return AlarmEvent(
            id=str(uuid.uuid4()),
            greenhouse_id="GH-001",
            metric=metric,
            value=value,
            threshold=low,
            level="warning",
            message=f"{metric} 过低: {value:.1f} (阈值: {low})",
            timestamp=now,
        )
    if value > high:
        return AlarmEvent(
            id=str(uuid.uuid4()),
            greenhouse_id="GH-001",
            metric=metric,
            value=value,
            threshold=high,
            level="critical" if value > high * 1.1 else "warning",
            message=f"{metric} 过高: {value:.1f} (阈值: {high})",
            timestamp=now,
        )
    return None


async def check_alarms(data: SensorData) -> list[AlarmEvent]:
    alarms = []

    alarm = _check_threshold(
        "temperature", data.temperature, settings.alarm_temp_low, settings.alarm_temp_high
    )
    if alarm:
        alarms.append(alarm)

    alarm = _check_threshold(
        "humidity", data.humidity, settings.alarm_humidity_low, settings.alarm_humidity_high
    )
    if alarm:
        alarms.append(alarm)

    if data.light > settings.alarm_light_high:
        alarms.append(
            AlarmEvent(
                id=str(uuid.uuid4()),
                greenhouse_id="GH-001",
                metric="light",
                value=data.light,
                threshold=settings.alarm_light_high,
                level="warning",
                message=f"光照过强: {data.light:.0f} lux (阈值: {settings.alarm_light_high})",
                timestamp=datetime.now(timezone.utc),
            )
        )

    if data.soil_moisture < settings.alarm_soil_moisture_low:
        if is_irrigating():
            pass
        else:
            alarms.append(
                AlarmEvent(
                    id=str(uuid.uuid4()),
                    greenhouse_id="GH-001",
                    metric="soil_moisture",
                    value=data.soil_moisture,
                    threshold=settings.alarm_soil_moisture_low,
                    level="critical",
                    message=f"土壤湿度过低: {data.soil_moisture:.1f}% (阈值: {settings.alarm_soil_moisture_low}%)",
                    timestamp=datetime.now(timezone.utc),
                )
            )

    for a in alarms:
        alarm_history.append(a)
        await broadcast({"type": "alarm", "data": a.model_dump(mode="json")})

    if len(alarm_history) > 1000:
        alarm_history[:] = alarm_history[-500:]

    return alarms


def get_alarm_history(limit: int = 50) -> list[AlarmEvent]:
    return list(reversed(alarm_history[-limit:]))
