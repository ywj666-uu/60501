from datetime import datetime, timezone

from fastapi import APIRouter
from influxdb_client import Point

from app.database import get_query_api, get_write_api
from app.config import settings
from app.models import SensorData
from app.services.alarm_service import check_alarms
from app.services.irrigation import check_irrigation
from app.services.websocket import broadcast
from app.services.cache import update_latest_cache

router = APIRouter(prefix="/api/sensors", tags=["sensors"])


@router.post("/data")
async def receive_sensor_data(data: SensorData):
    if data.timestamp is None:
        data.timestamp = datetime.now(timezone.utc)
    elif data.timestamp.tzinfo is None:
        data.timestamp = data.timestamp.replace(tzinfo=timezone.utc)

    point = (
        Point("environment")
        .tag("greenhouse_id", data.greenhouse_id)
        .field("temperature", data.temperature)
        .field("humidity", data.humidity)
        .field("light", data.light)
        .field("soil_moisture", data.soil_moisture)
        .time(data.timestamp)
    )
    get_write_api().write(bucket=settings.influxdb_bucket, record=point)

    sensor_dict = data.model_dump(mode="json")
    update_latest_cache(sensor_dict)
    await broadcast({"type": "sensor_data", "data": sensor_dict})
    await check_alarms(data)
    await check_irrigation(data.soil_moisture)

    return {"status": "ok"}


RANGE_SECONDS = {
    "-5m": 300, "-15m": 900, "-30m": 1800,
    "-1h": 3600, "-3h": 10800, "-6h": 21600,
    "-12h": 43200, "-24h": 86400, "-7d": 604800,
}


@router.get("/history")
async def get_sensor_history(
    range: str = "-1h",
    start: str | None = None,
    stop: str | None = None,
    points: int = 300,
    greenhouse_id: str = "GH-001",
):
    points = max(10, min(points, 2000))

    if start and stop:
        range_start = f'time(v: "{start}")'
        range_stop = f'time(v: "{stop}")'
        range_clause = f'range(start: {range_start}, stop: {range_stop})'
        # Parse ISO to compute window
        from datetime import datetime as dt
        t_start = dt.fromisoformat(start.replace("Z", "+00:00"))
        t_stop = dt.fromisoformat(stop.replace("Z", "+00:00"))
        total_seconds = (t_stop - t_start).total_seconds()
    else:
        range_clause = f'range(start: {range})'
        total_seconds = RANGE_SECONDS.get(range, 3600)

    window_seconds = max(1, int(total_seconds / points))

    if window_seconds <= 10:
        aggregate_clause = ""
    else:
        aggregate_clause = f'|> aggregateWindow(every: {window_seconds}s, fn: mean, createEmpty: false)'

    query = f'''
    from(bucket: "{settings.influxdb_bucket}")
      |> {range_clause}
      |> filter(fn: (r) => r._measurement == "environment")
      |> filter(fn: (r) => r.greenhouse_id == "{greenhouse_id}")
      {aggregate_clause}
      |> pivot(rowKey: ["_time"], columnKey: ["_field"], valueColumn: "_value")
    '''
    tables = get_query_api().query(query, org=settings.influxdb_org)

    results = []
    for table in tables:
        for record in table.records:
            ts = record.get_time()
            results.append({
                "timestamp": ts.isoformat() if ts.tzinfo else ts.replace(tzinfo=timezone.utc).isoformat(),
                "temperature": record.values.get("temperature"),
                "humidity": record.values.get("humidity"),
                "light": record.values.get("light"),
                "soil_moisture": record.values.get("soil_moisture"),
            })
    return results


@router.get("/latest")
async def get_latest_data(greenhouse_id: str = "GH-001"):
    query = f'''
    from(bucket: "{settings.influxdb_bucket}")
      |> range(start: -5m)
      |> filter(fn: (r) => r._measurement == "environment")
      |> filter(fn: (r) => r.greenhouse_id == "{greenhouse_id}")
      |> last()
      |> pivot(rowKey: ["_time"], columnKey: ["_field"], valueColumn: "_value")
    '''
    tables = get_query_api().query(query, org=settings.influxdb_org)

    for table in tables:
        for record in table.records:
            ts = record.get_time()
            return {
                "timestamp": ts.isoformat() if ts.tzinfo else ts.replace(tzinfo=timezone.utc).isoformat(),
                "temperature": record.values.get("temperature"),
                "humidity": record.values.get("humidity"),
                "light": record.values.get("light"),
                "soil_moisture": record.values.get("soil_moisture"),
            }
    return None
