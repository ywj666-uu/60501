import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Card, Select, Spin } from 'antd';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Brush,
  ReferenceArea,
} from 'recharts';
import { fetchSensorHistory } from '../api';

const RANGE_OPTIONS = [
  { value: '-30m', label: '最近30分钟' },
  { value: '-1h', label: '最近1小时' },
  { value: '-6h', label: '最近6小时' },
  { value: '-24h', label: '最近24小时' },
  { value: '-7d', label: '最近7天' },
];

const RANGE_MS = {
  '-30m': 30 * 60 * 1000,
  '-1h': 60 * 60 * 1000,
  '-6h': 6 * 60 * 60 * 1000,
  '-24h': 24 * 60 * 60 * 1000,
  '-7d': 7 * 24 * 60 * 60 * 1000,
};

export default function HistoryChart() {
  const [data, setData] = useState([]);
  const [range, setRange] = useState('-1h');
  const [loading, setLoading] = useState(false);
  const [chartWidth, setChartWidth] = useState(800);
  const containerRef = useRef(null);

  // Zoom state
  const [zoomStart, setZoomStart] = useState(null);
  const [zoomEnd, setZoomEnd] = useState(null);
  const [selecting, setSelecting] = useState(false);
  const [viewWindow, setViewWindow] = useState(null); // {start, stop} ISO strings

  const getPointCount = useCallback(() => {
    return Math.max(100, Math.min(Math.floor(chartWidth / 3), 1000));
  }, [chartWidth]);

  const loadData = useCallback(async () => {
    setLoading(true);
    const points = getPointCount();
    let history;
    if (viewWindow) {
      history = await fetchSensorHistory({
        start: viewWindow.start,
        stop: viewWindow.stop,
        points,
      });
    } else {
      history = await fetchSensorHistory({ range, points });
    }
    const formatted = (history || []).map((item) => ({
      ...item,
      time: new Date(item.timestamp).toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      _ts: new Date(item.timestamp).getTime(),
    }));
    setData(formatted);
    setLoading(false);
  }, [range, viewWindow, getPointCount]);

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 30000);
    return () => clearInterval(timer);
  }, [loadData]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setChartWidth(entry.contentRect.width);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleRangeChange = (val) => {
    setRange(val);
    setViewWindow(null);
  };

  const handleMouseDown = (e) => {
    if (e && e.activeLabel) {
      setSelecting(true);
      setZoomStart(e.activeLabel);
      setZoomEnd(null);
    }
  };

  const handleMouseMove = (e) => {
    if (selecting && e && e.activeLabel) {
      setZoomEnd(e.activeLabel);
    }
  };

  const handleMouseUp = () => {
    if (!selecting) return;
    setSelecting(false);

    if (!zoomStart || !zoomEnd) return;

    const startItem = data.find((d) => d.time === zoomStart);
    const endItem = data.find((d) => d.time === zoomEnd);
    if (!startItem || !endItem) return;

    let tsStart = startItem._ts;
    let tsStop = endItem._ts;
    if (tsStart > tsStop) [tsStart, tsStop] = [tsStop, tsStart];

    if (tsStop - tsStart < 5000) return;

    setViewWindow({
      start: new Date(tsStart).toISOString(),
      stop: new Date(tsStop).toISOString(),
    });
    setZoomStart(null);
    setZoomEnd(null);
  };

  const handleResetZoom = () => {
    setViewWindow(null);
  };

  const handleBrushChange = ({ startIndex, endIndex }) => {
    if (startIndex === undefined || endIndex === undefined) return;
    if (endIndex - startIndex < 3) return;

    const startTs = data[startIndex]?._ts;
    const endTs = data[endIndex]?._ts;
    if (!startTs || !endTs) return;

    setViewWindow({
      start: new Date(startTs).toISOString(),
      stop: new Date(endTs).toISOString(),
    });
  };

  return (
    <Card
      title="历史数据趋势"
      extra={
        <span>
          {viewWindow && (
            <a onClick={handleResetZoom} style={{ marginRight: 12 }}>
              重置缩放
            </a>
          )}
          <Select
            value={range}
            onChange={handleRangeChange}
            options={RANGE_OPTIONS}
            style={{ width: 140 }}
          />
        </span>
      }
      style={{ marginBottom: 16 }}
    >
      <Spin spinning={loading}>
        <div ref={containerRef}>
          <ResponsiveContainer width="100%" height={380}>
            <LineChart
              data={data}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis yAxisId="left" />
              <YAxis yAxisId="right" orientation="right" />
              <Tooltip />
              <Legend />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="temperature"
                stroke="#ff4d4f"
                name="温度(°C)"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="humidity"
                stroke="#1890ff"
                name="湿度(%)"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="light"
                stroke="#faad14"
                name="光照(lux)"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="soil_moisture"
                stroke="#52c41a"
                name="土壤湿度(%)"
                dot={false}
                isAnimationActive={false}
              />
              <Brush
                dataKey="time"
                height={30}
                stroke="#8884d8"
                onChange={handleBrushChange}
              />
              {selecting && zoomStart && zoomEnd && (
                <ReferenceArea
                  yAxisId="left"
                  x1={zoomStart}
                  x2={zoomEnd}
                  strokeOpacity={0.3}
                  fill="#8884d8"
                  fillOpacity={0.2}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Spin>
    </Card>
  );
}
