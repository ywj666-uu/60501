from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    influxdb_url: str = "http://localhost:8086"
    influxdb_token: str = "my-super-secret-token"
    influxdb_org: str = "greenhouse_org"
    influxdb_bucket: str = "greenhouse"

    # 报警阈值（独立于灌溉阈值）
    alarm_temp_high: float = 35.0
    alarm_temp_low: float = 10.0
    alarm_humidity_high: float = 90.0
    alarm_humidity_low: float = 30.0
    alarm_light_high: float = 100000.0
    alarm_soil_moisture_low: float = 20.0

    # 灌溉阈值（独立于报警阈值）
    irrigation_soil_threshold: float = 30.0
    irrigation_night_start: int = 22
    irrigation_night_end: int = 6

    class Config:
        env_file = ".env"


settings = Settings()
