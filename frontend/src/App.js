import React, { useState, useEffect } from 'react';
import { Layout, Menu, Badge, Typography, Space } from 'antd';
import {
  DashboardOutlined,
  LineChartOutlined,
  ControlOutlined,
  AlertOutlined,
  ExperimentOutlined,
} from '@ant-design/icons';
import Dashboard from './components/Dashboard';
import HistoryChart from './components/HistoryChart';
import DeviceControl from './components/DeviceControl';
import AlarmList from './components/AlarmList';
import RuleConfig from './components/RuleConfig';
import useWebSocket from './hooks/useWebSocket';

const { Header, Content, Sider } = Layout;
const { Title } = Typography;

export default function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [sensorData, setSensorData] = useState(null);
  const [newAlarm, setNewAlarm] = useState(null);
  const [deviceUpdate, setDeviceUpdate] = useState(null);
  const [alarmCount, setAlarmCount] = useState(0);

  const { lastMessage, connected } = useWebSocket();

  useEffect(() => {
    if (!lastMessage) return;

    switch (lastMessage.type) {
      case 'sensor_data':
      case 'sensor_heartbeat':
        setSensorData(lastMessage.data);
        break;
      case 'alarm':
        setNewAlarm(lastMessage.data);
        setAlarmCount((c) => c + 1);
        break;
      case 'device_status':
        setDeviceUpdate(lastMessage.data);
        break;
      default:
        break;
    }
  }, [lastMessage]);

  const menuItems = [
    { key: 'dashboard', icon: <DashboardOutlined />, label: '实时监控' },
    { key: 'history', icon: <LineChartOutlined />, label: '历史趋势' },
    { key: 'devices', icon: <ControlOutlined />, label: '设备控制' },
    {
      key: 'alarms',
      icon: <AlertOutlined />,
      label: (
        <Badge count={alarmCount} size="small" offset={[10, 0]}>
          报警记录
        </Badge>
      ),
    },
    { key: 'rules', icon: <ExperimentOutlined />, label: '灌溉规则' },
  ];

  const renderContent = () => {
    switch (currentPage) {
      case 'dashboard':
        return (
          <>
            <Dashboard sensorData={sensorData} />
            <HistoryChart />
          </>
        );
      case 'history':
        return <HistoryChart />;
      case 'devices':
        return <DeviceControl deviceUpdate={deviceUpdate} />;
      case 'alarms':
        return <AlarmList newAlarm={newAlarm} />;
      case 'rules':
        return <RuleConfig />;
      default:
        return <Dashboard sensorData={sensorData} />;
    }
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider breakpoint="lg" collapsedWidth="0">
        <div style={{ padding: '16px', textAlign: 'center' }}>
          <Title level={4} style={{ color: '#fff', margin: 0 }}>
            智慧温室
          </Title>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[currentPage]}
          items={menuItems}
          onClick={({ key }) => {
            setCurrentPage(key);
            if (key === 'alarms') setAlarmCount(0);
          }}
        />
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', padding: '0 24px' }}>
          <Space>
            <Badge status={connected ? 'success' : 'error'} />
            <span>{connected ? '已连接' : '断开连接'}</span>
          </Space>
        </Header>
        <Content style={{ margin: '24px 16px', padding: 24 }}>
          {renderContent()}
        </Content>
      </Layout>
    </Layout>
  );
}
