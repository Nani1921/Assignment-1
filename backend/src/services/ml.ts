import { Op } from 'sequelize';
import { Metric } from '../models/Metric';

// Simple z-score based anomaly detection placeholder
export async function detectAnomalies(minutes = 60) {
  const since = new Date(Date.now() - minutes * 60 * 1000);
  const rows = await Metric.findAll({
    attributes: ['timestamp', 'latencyMs', 'service', 'endpoint'],
    where: { timestamp: { [Op.gte]: since } },
    order: [['timestamp', 'ASC']]
  });

  const grouped: Record<string, number[]> = {};
  for (const r of rows) {
    const key = `${r.service}:${r.endpoint}`;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(r.latencyMs);
  }

  const anomalies: Array<{ key: string; index: number; value: number; z: number }> = [];
  for (const [key, series] of Object.entries(grouped)) {
    if (series.length < 10) continue;
    const mean = series.reduce((a, b) => a + b, 0) / series.length;
    const variance = series.reduce((a, b) => a + (b - mean) * (b - mean), 0) / series.length;
    const std = Math.sqrt(variance) || 1;
    series.forEach((v, i) => {
      const z = (v - mean) / std;
      if (Math.abs(z) > 3) anomalies.push({ key, index: i, value: v, z });
    });
  }

  return { anomalies };
}
