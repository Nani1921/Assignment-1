import { Router } from 'express';
import { detectAnomalies } from '../services/ml';

const router = Router();

router.get('/anomalies', async (_req, res) => {
  const data = await detectAnomalies();
  res.json(data);
});

export default router;
