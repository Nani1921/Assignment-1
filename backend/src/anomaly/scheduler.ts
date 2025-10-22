import Pino from 'pino';
import { metricsStore, SeriesPoint } from '../storage/store';
import { SimpleAnomalyDetector } from './detector';
import { sendAlerts } from '../alerts/alertService';
import { computeForecast } from './forecast';

const logger = Pino({ name: 'anomaly-scheduler' });

export function startAnomalyScheduler(): void {
  const detector = new SimpleAnomalyDetector();
  const intervalMs = 60_000;

  setInterval(async () => {
    try {
      // Derive keys from current memory window
      const live = metricsStore.getLiveMetrics();
      const services = Object.keys(live.services);
      for (const service of services) {
        const endpoints = Object.keys(live.services[service]?.endpoints ?? {});
        for (const endpoint of endpoints) {
          const series: SeriesPoint[] = metricsStore.getTimeSeries({ service, endpoint, windowMs: 10 * 60_000 });
          const anomalies = detector.detect(series);
          if (anomalies.length) {
            await sendAlerts(anomalies, { service, endpoint });
          }
          const forecast = computeForecast({ service, endpoint });
          const predictive: string[] = [];
          for (const item of forecast.items) {
            if (item.predictedInMs && item.predictedInMs < 10 * 60_000) {
              predictive.push(`${item.metric} crossing threshold ${item.threshold} in ~${Math.round(item.predictedInMs/1000)}s`);
            }
          }
          if (predictive.length) {
            await sendAlerts([{ t: Date.now(), metric: 'latency', score: 0, message: `Forecast: ${predictive.join('; ')}` }], { service, endpoint });
          }
        }
      }
    } catch (e) {
      logger.error(e, 'anomaly scheduler iteration failed');
    }
  }, intervalMs);
}
