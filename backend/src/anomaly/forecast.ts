import { metricsStore } from '../storage/store';

export type ForecastItem = {
  metric: 'p95Latency' | 'errorRate' | 'requestRate';
  current: number;
  predictedInMs?: number; // time to cross threshold if predicted within horizon
  threshold: number;
  slope: number; // per ms
  intercept: number;
};

function linearRegression(points: Array<{ x: number; y: number }>) {
  const n = points.length;
  const sx = points.reduce((a, p) => a + p.x, 0);
  const sy = points.reduce((a, p) => a + p.y, 0);
  const sxy = points.reduce((a, p) => a + p.x * p.y, 0);
  const sxx = points.reduce((a, p) => a + p.x * p.x, 0);
  const denom = n * sxx - sx * sx;
  const slope = denom === 0 ? 0 : (n * sxy - sx * sy) / denom;
  const intercept = (sy - slope * sx) / n;
  return { slope, intercept };
}

export function computeForecast(params: { service?: string; endpoint?: string; windowMs?: number; horizonMs?: number }): { items: ForecastItem[] } {
  const W = params.windowMs ?? 5 * 60_000;
  const H = params.horizonMs ?? 10 * 60_000;
  const series = metricsStore.getTimeSeries({ service: params.service, endpoint: params.endpoint, windowMs: W });
  const now = Date.now();
  const items: ForecastItem[] = [];

  if (series.length >= 6) {
    const xs = series.map(s => ({ x: (s.t - now), yLat: s.p95Latency, yErr: s.req ? s.err / s.req : 0, yReq: s.req }));
    const rLat = linearRegression(xs.map(p => ({ x: p.x, y: p.yLat })));
    const rErr = linearRegression(xs.map(p => ({ x: p.x, y: p.yErr })));
    const rReq = linearRegression(xs.map(p => ({ x: p.x, y: p.yReq })));

    const curLat = series[series.length - 1].p95Latency;
    const curErr = series[series.length - 1].req ? series[series.length - 1].err / series[series.length - 1].req : 0;
    const curReq = series[series.length - 1].req;

    const latThreshold = Number(process.env.LATENCY_THRESHOLD_MS ?? 500);
    const errThreshold = Number(process.env.ERROR_RATE_THRESHOLD ?? 0.05);
    const reqThreshold = Number(process.env.REQUEST_RATE_MIN ?? 1);

    const eta = (thr: number, m: number, b: number) => {
      if (m === 0) return undefined;
      const t = (thr - b) / m;
      if (t > 0 && t <= H) return Math.round(t);
      return undefined;
    };

    items.push({ metric: 'p95Latency', current: curLat, threshold: latThreshold, slope: rLat.slope, intercept: rLat.intercept, predictedInMs: rLat.slope > 0 ? eta(latThreshold, rLat.slope, rLat.intercept) : undefined });
    items.push({ metric: 'errorRate', current: curErr, threshold: errThreshold, slope: rErr.slope, intercept: rErr.intercept, predictedInMs: rErr.slope > 0 ? eta(errThreshold, rErr.slope, rErr.intercept) : undefined });
    const etaReq = rReq.slope < 0 ? eta(reqThreshold, rReq.slope, rReq.intercept) : undefined;
    items.push({ metric: 'requestRate', current: curReq, threshold: reqThreshold, slope: rReq.slope, intercept: rReq.intercept, predictedInMs: etaReq });
  }

  return { items };
}
