import Pino from 'pino';

export type IngestEvent = {
  apiKey: string;
  service: string;
  endpoint: string;
  method?: string;
  timestamp: number;
  latencyMs: number;
  statusCode: number;
  success: boolean;
  errorMessage?: string;
};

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

export type SeriesPoint = { t: number; req: number; err: number; avgLatency: number; p95Latency: number };

class MetricsStore {
  private logger = Pino({ name: 'metrics-store' });
  private events: IngestEvent[] = [];
  private windowMs = 5 * 60_000; // 5 minutes in-memory window

  ingest(event: IngestEvent): void {
    this.events.push(event);
    const cutoff = Date.now() - this.windowMs;
    while (this.events.length && this.events[0].timestamp < cutoff) {
      this.events.shift();
    }
  }

  getLiveMetrics(): LiveMetrics {
    const grouped = new Map<string, Map<string, IngestEvent[]>>();
    for (const ev of this.events) {
      const svc = grouped.get(ev.service) ?? new Map<string, IngestEvent[]>();
      const arr = svc.get(ev.endpoint) ?? [];
      arr.push(ev);
      svc.set(ev.endpoint, arr);
      grouped.set(ev.service, svc);
    }

    const services: LiveMetrics['services'] = {};
    const now = Date.now();

    for (const [service, endpointsMap] of grouped) {
      services[service] = { endpoints: {} };
      for (const [endpoint, arr] of endpointsMap) {
        const oneMinCutoff = now - 60_000;
        const lastMin = arr.filter(e => e.timestamp >= oneMinCutoff);
        const req = lastMin.length;
        const errs = lastMin.filter(e => !e.success).length;
        const latencies = lastMin.map(e => e.latencyMs).sort((a,b) => a-b);
        const avgLatency = latencies.length ? (latencies.reduce((a,b)=>a+b,0) / latencies.length) : 0;
        const p95 = latencies.length ? latencies[Math.floor(0.95 * (latencies.length - 1))] : 0;
        const errorRate = req ? errs / req : 0;

        const uptimeWindow = arr.filter(e => e.timestamp >= now - this.windowMs);
        const uptimePercent = uptimeWindow.length ? (uptimeWindow.filter(e => e.success).length / uptimeWindow.length) * 100 : 100;

        services[service].endpoints[endpoint] = {
          requestRatePerMin: req,
          avgLatencyMs: Math.round(avgLatency),
          p95LatencyMs: Math.round(p95),
          errorRate: Number(errorRate.toFixed(4)),
          uptimePercent: Number(uptimePercent.toFixed(2)),
          lastUpdated: now,
        };
      }
    }

    return { services };
  }

  getTimeSeries(params: { service?: string; endpoint?: string; windowMs?: number }): SeriesPoint[] {
    const windowMs = params.windowMs ?? 60_000;
    const now = Date.now();
    const cutoff = now - windowMs;
    const slice = this.events.filter(e => e.timestamp >= cutoff &&
      (!params.service || e.service === params.service) &&
      (!params.endpoint || e.endpoint === params.endpoint));
    // aggregate into 5s buckets
    const bucketMs = 5000;
    const buckets = new Map<number, IngestEvent[]>();
    for (const ev of slice) {
      const t = Math.floor(ev.timestamp / bucketMs) * bucketMs;
      const arr = buckets.get(t) ?? [];
      arr.push(ev);
      buckets.set(t, arr);
    }
    const series: SeriesPoint[] = [];
    for (const [t, arr] of [...buckets.entries()].sort((a,b)=>a[0]-b[0])) {
      const req = arr.length;
      const err = arr.filter(e => !e.success).length;
      const lats = arr.map(e => e.latencyMs).sort((a,b)=>a-b);
      const avg = lats.length ? lats.reduce((a,b)=>a+b,0)/lats.length : 0;
      const p95 = lats.length ? lats[Math.floor(0.95 * (lats.length - 1))] : 0;
      series.push({ t, req, err, avgLatency: Math.round(avg), p95Latency: Math.round(p95) });
    }
    return series;
  }
}

export const metricsStore = new MetricsStore();
