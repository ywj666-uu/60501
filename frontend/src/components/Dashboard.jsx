import React from 'react';
import { Card, Col, Row, Statistic, Tag } from 'antd';
import {
  DashboardOutlined,
  CloudOutlined,
  BulbOutlined,
  ExperimentOutlined,
} from '@ant-design/icons';

export default function Dashboard({ sensorData }) {
  if (!sensorData) {
    return (
      <Card title="实时数据" style={{ marginBottom: 16 }}>
        <p>等待数据...</p>
      </Card>
    );
  }

  const cards = [
    {
      title: '温度',
      value: sensorData.temperature,
      suffix: '°C',
      icon: <DashboardOutlined style={{ fontSize: 24, color: '#ff4d4f' }} />,
      color: sensorData.temperature > 35 ? '#fff2f0' : '#f6ffed',
    },
    {
      title: '湿度',
      value: sensorData.humidity,
      suffix: '%',
      icon: <CloudOutlined style={{ fontSize: 24, color: '#1890ff' }} />,
      color: '#f0f5ff',
    },
    {
      title: '光照强度',
      value: sensorData.light,
      suffix: 'lux',
      icon: <BulbOutlined style={{ fontSize: 24, color: '#faad14' }} />,
      color: '#fffbe6',
    },
    {
      title: '土壤湿度',
      value: sensorData.soil_moisture,
      suffix: '%',
      icon: <ExperimentOutlined style={{ fontSize: 24, color: '#52c41a' }} />,
      color: sensorData.soil_moisture < 20 ? '#fff2f0' : '#f6ffed',
    },
  ];

  return (
    <div style={{ marginBottom: 16 }}>
      <Row gutter={[16, 16]}>
        {cards.map((c) => (
          <Col xs={24} sm={12} lg={6} key={c.title}>
            <Card style={{ background: c.color }}>
              <Statistic
                title={
                  <span>
                    {c.icon} {c.title}
                  </span>
                }
                value={c.value}
                precision={1}
                suffix={c.suffix}
              />
            </Card>
          </Col>
        ))}
      </Row>
      {sensorData.timestamp && (
        <Tag color="blue" style={{ marginTop: 8 }}>
          最后更新: {new Date(sensorData.timestamp).toLocaleTimeString()}
        </Tag>
      )}
    </div>
  );
}
