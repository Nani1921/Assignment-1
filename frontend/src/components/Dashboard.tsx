import { useEffect, useMemo, useRef, useState } from 'react';
import { LiveMetrics, connectWs, fetchSeries } from '../api';
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import Insights from './Insights';

export default function Dashboard() {
  const [live, setLive] = useState<LiveMetrics | null>(null);
  const [selected, setSelected] = useState<{ service?: string; endpoint?: string }>({});
  const [series, setSeries] = useState<Array<{ t: number; req: number; err: number; avgLatency: number; p95Latency: number }>>([]);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const ws = connectWs();
    wsRef.current = ws;
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'live_metrics') {
          setLive(msg.data);
        }
      } catch {}
    };
    return () => { ws.close(); };
  }, []);

  useEffect(() => {
    const run = async () => {
      const s = await fetchSeries({ ...selected, windowMs: 5 * 60_000 });
      setSeries(s);
    };
    run().catch(() => void 0);
    const id = setInterval(() => run().catch(() => void 0), 5000);
    return () => clearInterval(id);
  }, [selected.service, selected.endpoint]);

  const services = useMemo(() => Object.keys(live?.services ?? {}), [live]);
  const endpoints = useMemo(() => selected.service ? Object.keys(live?.services[selected.service]?.endpoints ?? {}) : [], [live, selected.service]);

  return (
    <div style={{ padding: 16 }}>
      <h2>API Monitoring Dashboard</h2>
      <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
        <select value={selected.service ?? ''} onChange={(e) => setSelected({ service: e.target.value || undefined, endpoint: undefined })}>
          <option value="">All Services</option>
          {services.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={selected.endpoint ?? ''} onChange={(e) => setSelected(prev => ({ ...prev, endpoint: e.target.value || undefined }))}>
          <option value="">All Endpoints</option>
          {endpoints.map(e => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
        {selected.service && selected.endpoint ? (
          <>
            <MetricCard title="Req/min" value={formatNumber(live?.services[selected.service]?.endpoints[selected.endpoint]?.requestRatePerMin)} />
            <MetricCard title="Avg Latency (ms)" value={formatNumber(live?.services[selected.service]?.endpoints[selected.endpoint]?.avgLatencyMs)} />
            <MetricCard title="p95 Latency (ms)" value={formatNumber(live?.services[selected.service]?.endpoints[selected.endpoint]?.p95LatencyMs)} />
            <MetricCard title="Error Rate" value={`${((live?.services[selected.service]?.endpoints[selected.endpoint]?.errorRate ?? 0) * 100).toFixed(2)}%`} />
          </>
        ) : (
          <div style={{ gridColumn: '1 / -1' }}>Select a service and endpoint to see metrics.</div>
        )}
      </div>

      <div style={{ height: 320 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
            <Line type="monotone" dataKey="avgLatency" stroke="#8884d8" name="Avg Latency" dot={false} />
            <Line type="monotone" dataKey="p95Latency" stroke="#82ca9d" name="p95 Latency" dot={false} />
            <Line type="monotone" dataKey="req" stroke="#ff7300" name="Requests" dot={false} yAxisId="right" />
            <CartesianGrid stroke="#ccc" strokeDasharray="5 5" />
            <XAxis dataKey="t" tickFormatter={(t) => new Date(t).toLocaleTimeString()} />
            <YAxis />
            <YAxis yAxisId="right" orientation="right" />
            <Tooltip labelFormatter={(t) => new Date(Number(t)).toLocaleTimeString()} />
            <Legend />
          </LineChart>
        </ResponsiveContainer>
      </div>

  <div style={{ marginTop: 16 }}>
    <Insights service={selected.service} endpoint={selected.endpoint} />
  </div>
    </div>
  );
}

function MetricCard(props: { title: string; value?: string | number }) {
  return (
    <div style={{ padding: 12, border: '1px solid #ddd', borderRadius: 8 }}>
      <div style={{ fontSize: 12, color: '#666' }}>{props.title}</div>
      <div style={{ fontSize: 24, fontWeight: 600 }}>{props.value ?? '-'}</div>
    </div>
  );
}

function formatNumber(n?: number) {
  if (n == null) return '-';
  return Intl.NumberFormat().format(n);
}
