from datetime import datetime, timezone, timedelta

from app.models import IrrigationRule
from app.services.websocket import broadcast

current_rule = IrrigationRule()

irrigation_log: list[dict] = []

_irrigation_suppress_until: datetime | None = None

IRRIGATION_SUPPRESS_DURATION = timedelta(minutes=5)


def is_irrigating() -> bool:
    if _irrigation_suppress_until is None:
        return False
    return datetime.now(timezone.utc) < _irrigation_suppress_until


def is_night_time(rule: IrrigationRule) -> bool:
    """判断当前是否在夜间时段内。支持跨午夜（如 22:00 ~ 06:00）。"""
    now = datetime.now()
    current_minutes = now.hour * 60 + now.minute
    start_minutes = rule.night_start_hour * 60 + rule.night_start_minute
    end_minutes = rule.night_end_hour * 60 + rule.night_end_minute

    if start_minutes == end_minutes:
        return False

    if start_minutes > end_minutes:
        # 跨午夜: 例如 22:00~06:00，当前在 [22:00,24:00) 或 [00:00,06:00) 内
        return current_minutes >= start_minutes or current_minutes < end_minutes

    # 同日: 例如 01:00~05:00
    return start_minutes <= current_minutes < end_minutes


async def check_irrigation(soil_moisture: float) -> bool:
    global _irrigation_suppress_until

    if not current_rule.enabled:
        return False

    if soil_moisture >= current_rule.soil_threshold:
        return False

    if not is_night_time(current_rule):
        return False

    now = datetime.now(timezone.utc)
    _irrigation_suppress_until = now + IRRIGATION_SUPPRESS_DURATION

    event = {
        "triggered_at": now.isoformat(),
        "soil_moisture": soil_moisture,
        "threshold": current_rule.soil_threshold,
        "message": f"自动灌溉触发: 土壤湿度 {soil_moisture:.1f}% < {current_rule.soil_threshold}%",
    }
    irrigation_log.append(event)
    if len(irrigation_log) > 200:
        irrigation_log[:] = irrigation_log[-100:]

    await broadcast({"type": "irrigation", "data": event})
    return True


def get_rule() -> IrrigationRule:
    return current_rule


def update_rule(rule: IrrigationRule) -> IrrigationRule:
    global current_rule
    current_rule = rule
    return current_rule


def get_irrigation_log(limit: int = 50) -> list[dict]:
    return list(reversed(irrigation_log[-limit:]))
