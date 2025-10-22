import { Router } from 'express';
import { computeForecast } from '../anomaly/forecast';

export const router = Router();

router.get('/', (req, res) => {
  const { service, endpoint, windowMs, horizonMs } = req.query as Record<string, string>;
  const { items } = computeForecast({ service, endpoint, windowMs: windowMs ? Number(windowMs) : undefined, horizonMs: horizonMs ? Number(horizonMs) : undefined });
  res.json({ items });
});
