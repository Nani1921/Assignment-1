import { Op, fn, col, literal } from 'sequelize';
import { Metric } from '../models/Metric';

export async function getAggregatedMetrics(service: string | null, minutes = 15) {
  const since = new Date(Date.now() - minutes * 60 * 1000);
  const where: any = { timestamp: { [Op.gte]: since } };
  if (service) where.service = service;

  const rows = await Metric.findAll({
    attributes: [
      'service',
      'endpoint',
      [fn('COUNT', col('id')), 'requestCount'],
      [fn('AVG', col('latencyMs')), 'avgLatency'],
      [fn('PERCENTILE_CONT', 0.95).over(literal('(ORDER BY "latencyMs")')), 'p95Latency'],
      [fn('SUM', literal('CASE WHEN "statusCode" >= 500 THEN 1 ELSE 0 END')), 'errorCount']
    ],
    where,
    group: ['service', 'endpoint']
  });

  return rows.map(r => r.toJSON());
}
