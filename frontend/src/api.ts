export type LiveMetrics = {
  services: Record<string, {
    endpoints: Record<string, {
      requestRatePerMin: number;
      avgLatencyMs: number;
      p95LatencyMs: number;
      errorRate: number;
      uptimePercent: number;
      lastUpdated: number;
    }>;
  }>;
};

export async function fetchLiveMetrics(baseUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000') {
  const res = await fetch(`${baseUrl}/api/metrics/live`);
  if (!res.ok) throw new Error('Failed to fetch live metrics');
  return res.json() as Promise<LiveMetrics>; 
}

export async function fetchSeries(params: { service?: string; endpoint?: string; windowMs?: number }, baseUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000') {
  const qs = new URLSearchParams();
  if (params.service) qs.set('service', params.service);
  if (params.endpoint) qs.set('endpoint', params.endpoint);
  if (params.windowMs) qs.set('windowMs', String(params.windowMs));
  const res = await fetch(`${baseUrl}/api/metrics/series?${qs.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch series');
  return res.json() as Promise<Array<{ t: number; req: number; err: number; avgLatency: number; p95Latency: number }>>;
}

export function connectWs(baseUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000') {
  const url = new URL(baseUrl);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.pathname = '/ws';
  return new WebSocket(url.toString());
}
