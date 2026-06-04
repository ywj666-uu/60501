# 智慧温室环境调控系统

基于 FastAPI + React + InfluxDB 的智慧温室环境监控与自动调控系统。

## 功能特性

- **实时监控**: WebSocket 推送温度、湿度、光照、土壤湿度数据
- **历史趋势**: 可选时间范围的多指标折线图
- **阈值报警**: 超出预设范围自动产生报警通知
- **设备控制**: 远程开关风机、遮阳帘、灌溉系统
- **自动灌溉**: 基于规则的灌溉触发（土壤湿度 + 夜间时段）
- **传感器模拟器**: 开发测试用，每10秒生成逼真数据

## 技术栈

| 层级 | 技术 |
|------|------|
| 后端 | Python FastAPI, InfluxDB 2.x |
| 前端 | React 18, Ant Design, Recharts |
| 实时通信 | WebSocket |
| 时序数据库 | InfluxDB 2.x (Flux 查询) |

## 快速启动

### 1. 启动 InfluxDB

```bash
docker run -d --name influxdb -p 8086:8086 \
  -e DOCKER_INFLUXDB_INIT_MODE=setup \
  -e DOCKER_INFLUXDB_INIT_USERNAME=admin \
  -e DOCKER_INFLUXDB_INIT_PASSWORD=admin12345 \
  -e DOCKER_INFLUXDB_INIT_ORG=greenhouse_org \
  -e DOCKER_INFLUXDB_INIT_BUCKET=greenhouse \
  -e DOCKER_INFLUXDB_INIT_ADMIN_TOKEN=my-super-secret-token \
  influxdb:2
```

### 2. 启动后端

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 3. 启动前端

```bash
cd frontend
npm install
npm start
```

### 4. 启动传感器模拟器

```bash
cd backend
python -m app.simulator
```

浏览器打开 http://localhost:3000 即可查看实时仪表盘。

## API 文档

启动后端后访问 http://localhost:8000/docs 查看完整 Swagger 文档。

### 主要接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/sensors/data` | 上报传感器数据 |
| GET | `/api/sensors/history` | 查询历史数据 |
| GET | `/api/sensors/latest` | 获取最新数据 |
| GET | `/api/devices/` | 获取设备列表 |
| POST | `/api/devices/{id}/control` | 控制设备 |
| GET | `/api/alarms/` | 获取报警记录 |
| GET | `/api/rules/irrigation` | 获取灌溉规则 |
| PUT | `/api/rules/irrigation` | 更新灌溉规则 |
| WS | `/ws` | WebSocket 实时数据流 |

## 自动灌溉规则

当同时满足以下条件时触发自动灌溉：
1. 土壤湿度 < 配置阈值（默认 30%）
2. 当前时间在夜间时段内（默认 22:00 - 06:00）
3. 规则开关已启用

## 配置说明

环境变量或 `.env` 文件：

```env
INFLUXDB_URL=http://localhost:8086
INFLUXDB_TOKEN=my-super-secret-token
INFLUXDB_ORG=greenhouse_org
INFLUXDB_BUCKET=greenhouse
```
