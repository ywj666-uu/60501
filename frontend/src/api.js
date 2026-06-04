const API_BASE = 'http://localhost:8000';

export async function fetchLatestData() {
  const res = await fetch(`${API_BASE}/api/sensors/latest`);
  return res.json();
}

export async function fetchSensorHistory({ range = '-1h', start, stop, points } = {}) {
  const params = new URLSearchParams();
  if (start && stop) {
    params.set('start', start);
    params.set('stop', stop);
  } else {
    params.set('range', range);
  }
  if (points) params.set('points', String(points));
  const res = await fetch(`${API_BASE}/api/sensors/history?${params}`);
  return res.json();
}

export async function fetchDevices() {
  const res = await fetch(`${API_BASE}/api/devices/`);
  return res.json();
}

export async function controlDevice(deviceId, action) {
  const res = await fetch(`${API_BASE}/api/devices/${deviceId}/control`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchAlarms(limit = 50) {
  const res = await fetch(`${API_BASE}/api/alarms/?limit=${limit}`);
  return res.json();
}

export async function fetchIrrigationRule() {
  const res = await fetch(`${API_BASE}/api/rules/irrigation`);
  return res.json();
}

export async function updateIrrigationRule(rule) {
  const res = await fetch(`${API_BASE}/api/rules/irrigation`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(rule),
  });
  return res.json();
}

export async function fetchIrrigationLog(limit = 50) {
  const res = await fetch(`${API_BASE}/api/rules/irrigation/log?limit=${limit}`);
  return res.json();
}
