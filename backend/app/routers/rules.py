from fastapi import APIRouter

from app.models import IrrigationRule
from app.services.irrigation import get_irrigation_log, get_rule, update_rule

router = APIRouter(prefix="/api/rules", tags=["rules"])


@router.get("/irrigation")
async def get_irrigation_rule():
    return get_rule()


@router.put("/irrigation")
async def set_irrigation_rule(rule: IrrigationRule):
    return update_rule(rule)


@router.get("/irrigation/log")
async def get_irrigation_history(limit: int = 50):
    return get_irrigation_log(limit)
