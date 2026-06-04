import React, { useEffect, useState } from 'react';
import { Card, Form, InputNumber, Switch, TimePicker, Button, message, List } from 'antd';
import dayjs from 'dayjs';
import { fetchIrrigationRule, updateIrrigationRule, fetchIrrigationLog } from '../api';

export default function RuleConfig() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [log, setLog] = useState([]);

  useEffect(() => {
    fetchIrrigationRule().then((rule) => {
      form.setFieldsValue({
        enabled: rule.enabled,
        soil_threshold: rule.soil_threshold,
        night_start: dayjs().hour(rule.night_start_hour).minute(rule.night_start_minute),
        night_end: dayjs().hour(rule.night_end_hour).minute(rule.night_end_minute),
      });
    });
    fetchIrrigationLog().then(setLog);
  }, [form]);

  const onFinish = async (values) => {
    setLoading(true);
    const rule = {
      enabled: values.enabled,
      soil_threshold: values.soil_threshold,
      night_start_hour: values.night_start.hour(),
      night_start_minute: values.night_start.minute(),
      night_end_hour: values.night_end.hour(),
      night_end_minute: values.night_end.minute(),
    };
    await updateIrrigationRule(rule);
    message.success('灌溉规则已更新');
    setLoading(false);
  };

  return (
    <div>
      <Card title="自动灌溉规则配置" style={{ marginBottom: 16 }}>
        <Form form={form} layout="inline" onFinish={onFinish}>
          <Form.Item name="enabled" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="soil_threshold" label="灌溉触发阈值(%)">
            <InputNumber min={0} max={100} />
          </Form.Item>
          <Form.Item name="night_start" label="夜间开始">
            <TimePicker format="HH:mm" />
          </Form.Item>
          <Form.Item name="night_end" label="夜间结束">
            <TimePicker format="HH:mm" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading}>
              保存规则
            </Button>
          </Form.Item>
        </Form>
      </Card>

      <Card title="灌溉触发记录">
        {log.length === 0 ? (
          <p>暂无灌溉记录</p>
        ) : (
          <List
            size="small"
            dataSource={log}
            style={{ maxHeight: 250, overflow: 'auto' }}
            renderItem={(item) => (
              <List.Item>
                <List.Item.Meta
                  title={item.message}
                  description={new Date(item.triggered_at).toLocaleString()}
                />
              </List.Item>
            )}
          />
        )}
      </Card>
    </div>
  );
}
