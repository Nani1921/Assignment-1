import { Router } from 'express';
import { metricsStore } from '../storage/store';
import { SimpleAnomalyDetector } from '../anomaly/detector';
import { sendAlerts } from '../alerts/alertService';

export const router = Router();

router.get('/', async (req, res) => {
  const { service, endpoint, windowMs } = req.query as Record<string, string>;
  const series = metricsStore.getTimeSeries({
    service,
    endpoint,
    windowMs: windowMs ? Number(windowMs) : 5 * 60_000,
  });
  const detector = new SimpleAnomalyDetector();
  const anomalies = detector.detect(series);
  await sendAlerts(anomalies, { service, endpoint });
  res.json({ anomalies });
});
