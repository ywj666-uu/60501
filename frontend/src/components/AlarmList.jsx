import React, { useEffect, useState } from 'react';
import { Card, List, Tag, Empty } from 'antd';
import { AlertOutlined } from '@ant-design/icons';
import { fetchAlarms } from '../api';

export default function AlarmList({ newAlarm }) {
  const [alarms, setAlarms] = useState([]);

  useEffect(() => {
    fetchAlarms().then(setAlarms);
  }, []);

  useEffect(() => {
    if (newAlarm) {
      setAlarms((prev) => [newAlarm, ...prev].slice(0, 50));
    }
  }, [newAlarm]);

  return (
    <Card title="报警记录" style={{ marginBottom: 16 }}>
      {alarms.length === 0 ? (
        <Empty description="暂无报警" />
      ) : (
        <List
          size="small"
          dataSource={alarms}
          style={{ maxHeight: 300, overflow: 'auto' }}
          renderItem={(alarm) => (
            <List.Item>
              <List.Item.Meta
                avatar={
                  <AlertOutlined
                    style={{
                      color: alarm.level === 'critical' ? '#ff4d4f' : '#faad14',
                      fontSize: 18,
                    }}
                  />
                }
                title={
                  <span>
                    {alarm.message}
                    <Tag
                      color={alarm.level === 'critical' ? 'red' : 'orange'}
                      style={{ marginLeft: 8 }}
                    >
                      {alarm.level === 'critical' ? '严重' : '警告'}
                    </Tag>
                  </span>
                }
                description={new Date(alarm.timestamp).toLocaleString()}
              />
            </List.Item>
          )}
        />
      )}
    </Card>
  );
}
