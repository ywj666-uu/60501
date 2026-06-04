latest_sensor_data: dict | None = None


def update_latest_cache(data: dict):
    global latest_sensor_data
    latest_sensor_data = data


def get_latest_cache() -> dict | None:
    return latest_sensor_data
