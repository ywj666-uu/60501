from influxdb_client import InfluxDBClient
from influxdb_client.client.write_api import SYNCHRONOUS

from app.config import settings

client = InfluxDBClient(
    url=settings.influxdb_url,
    token=settings.influxdb_token,
    org=settings.influxdb_org,
)

write_api = client.write_api(write_options=SYNCHRONOUS)
query_api = client.query_api()


def get_write_api():
    return write_api


def get_query_api():
    return query_api


def close_db():
    client.close()
