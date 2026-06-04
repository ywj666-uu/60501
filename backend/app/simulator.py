"""
传感器数据模拟器
每隔10秒生成随机但合理的温室环境数据并上报到后端
"""

import asyncio
import random
import time

import httpx

API_URL = "http://localhost:8000/api/sensors/data"

temperature = 25.0
humidity = 60.0
light = 30000.0
soil_moisture = 45.0


def drift(current: float, target: float, max_delta: float) -> float:
    delta = random.uniform(-max_delta, max_delta)
    pull = (target - current) * 0.05
    return current + delta + pull


async def simulate():
    global temperature, humidity, light, soil_moisture

    print("🌱 温室传感器模拟器已启动")
    print(f"   上报地址: {API_URL}")
    print(f"   上报间隔: 10秒")
    print("-" * 40)

    async with httpx.AsyncClient() as client:
        while True:
            temperature = max(5, min(45, drift(temperature, 26, 0.5)))
            humidity = max(20, min(95, drift(humidity, 65, 1.5)))

            hour = time.localtime().tm_hour
            target_light = 50000 if 6 <= hour <= 18 else 100
            light = max(0, min(120000, drift(light, target_light, 2000)))

            soil_moisture = max(10, min(90, drift(soil_moisture, 40, 0.8)))

            data = {
                "greenhouse_id": "GH-001",
                "temperature": round(temperature, 2),
                "humidity": round(humidity, 2),
                "light": round(light, 1),
                "soil_moisture": round(soil_moisture, 2),
            }

            try:
                resp = await client.post(API_URL, json=data)
                status = "✓" if resp.status_code == 200 else f"✗ {resp.status_code}"
            except httpx.ConnectError:
                status = "✗ 连接失败"

            print(
                f"[{time.strftime('%H:%M:%S')}] {status} | "
                f"温度={data['temperature']}°C "
                f"湿度={data['humidity']}% "
                f"光照={data['light']}lux "
                f"土壤={data['soil_moisture']}%"
            )

            await asyncio.sleep(10)


if __name__ == "__main__":
    asyncio.run(simulate())
