import { Router } from 'express';
import { getAggregatedMetrics } from '../services/aggregation';

const router = Router();

router.get('/', async (req, res) => {
  const service = (req.query.service as string) || null;
  const minutes = req.query.minutes ? Number(req.query.minutes) : 15;
  const data = await getAggregatedMetrics(service, minutes);
  res.json(data);
});

export default router;
