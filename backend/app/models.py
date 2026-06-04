from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class SensorData(BaseModel):
    greenhouse_id: str = "GH-001"
    temperature: float
    humidity: float
    light: float
    soil_moisture: float
    timestamp: Optional[datetime] = None


class DeviceCommand(BaseModel):
    action: str  # "on" or "off"


class DeviceStatus(BaseModel):
    device_id: str
    name: str
    status: str  # "on" or "off"
    updated_at: Optional[datetime] = None


class AlarmEvent(BaseModel):
    id: str
    greenhouse_id: str
    metric: str
    value: float
    threshold: float
    level: str  # "warning" or "critical"
    message: str
    timestamp: datetime


class IrrigationRule(BaseModel):
    enabled: bool = True
    soil_threshold: float = 30.0
    night_start_hour: int = 22
    night_start_minute: int = 0
    night_end_hour: int = 6
    night_end_minute: int = 0


class WebSocketMessage(BaseModel):
    type: str  # "sensor_data", "alarm", "device_status", "irrigation"
    data: dict
