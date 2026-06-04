import React, { useEffect, useState } from 'react';
import { Card, List, Switch, Tag, message } from 'antd';
import { PoweroffOutlined } from '@ant-design/icons';
import { fetchDevices, controlDevice } from '../api';

export default function DeviceControl({ deviceUpdate }) {
  const [devices, setDevices] = useState([]);
  const [loadingIds, setLoadingIds] = useState(new Set());

  useEffect(() => {
    fetchDevices().then(setDevices);
  }, []);

  useEffect(() => {
    if (deviceUpdate) {
      setDevices((prev) =>
        prev.map((d) =>
          d.device_id === deviceUpdate.device_id ? { ...d, ...deviceUpdate } : d
        )
      );
    }
  }, [deviceUpdate]);

  const handleToggle = async (device) => {
    const prevStatus = device.status;
    const newAction = prevStatus === 'on' ? 'off' : 'on';

    setLoadingIds((s) => new Set(s).add(device.device_id));

    try {
      const res = await controlDevice(device.device_id, newAction);
      if (res.status === 'ok') {
        setDevices((prev) =>
          prev.map((d) =>
            d.device_id === device.device_id ? { ...d, status: newAction } : d
          )
        );
        message.success(`${device.name} 已${newAction === 'on' ? '开启' : '关闭'}`);
      } else {
        message.error(`操作失败: ${res.detail || '未知错误'}`);
      }
    } catch (err) {
      message.error(`控制指令执行失败，设备状态未变更`);
      setDevices((prev) =>
        prev.map((d) =>
          d.device_id === device.device_id ? { ...d, status: prevStatus } : d
        )
      );
    } finally {
      setLoadingIds((s) => {
        const next = new Set(s);
        next.delete(device.device_id);
        return next;
      });
    }
  };

  return (
    <Card title="设备控制" style={{ marginBottom: 16 }}>
      <List
        dataSource={devices}
        renderItem={(device) => (
          <List.Item
            actions={[
              <Switch
                checkedChildren="开"
                unCheckedChildren="关"
                checked={device.status === 'on'}
                loading={loadingIds.has(device.device_id)}
                disabled={loadingIds.has(device.device_id)}
                onChange={() => handleToggle(device)}
              />,
            ]}
          >
            <List.Item.Meta
              avatar={<PoweroffOutlined style={{ fontSize: 20 }} />}
              title={device.name}
              description={
                <Tag color={device.status === 'on' ? 'green' : 'default'}>
                  {device.status === 'on' ? '运行中' : '已关闭'}
                </Tag>
              }
            />
          </List.Item>
        )}
      />
    </Card>
  );
}
