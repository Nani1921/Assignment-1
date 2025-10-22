import { Router } from 'express';
import { metricsStore } from '../storage/store';

export const router = Router();

router.get('/live', (_req, res) => {
  res.json(metricsStore.getLiveMetrics());
});

router.get('/series', (req, res) => {
  const { service, endpoint, windowMs } = req.query as Record<string, string>;
  const series = metricsStore.getTimeSeries({
    service,
    endpoint,
    windowMs: windowMs ? Number(windowMs) : 60_000,
  });
  res.json(series);
});
