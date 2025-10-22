import { Router } from 'express';
import Joi from 'joi';
import { Metric } from '../models/Metric';
import type { Server as IOServer } from 'socket.io';

const router = Router();

const metricSchema = Joi.object({
  service: Joi.string().max(128).required(),
  endpoint: Joi.string().max(256).required(),
  method: Joi.string().valid('GET','POST','PUT','DELETE','PATCH','HEAD','OPTIONS').required(),
  statusCode: Joi.number().integer().min(100).max(599).required(),
  latencyMs: Joi.number().min(0).required(),
  timestamp: Joi.date().optional(),
  error: Joi.boolean().optional()
});

router.post('/', async (req, res) => {
  const { error, value } = metricSchema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  const record = await Metric.create(value);

  const io = req.app.get('io') as IOServer;
  io.emit('metric', record.toJSON());

  return res.status(201).json({ ok: true });
});

router.get('/latest', async (_req, res) => {
  const records = await Metric.findAll({ order: [['timestamp', 'DESC']], limit: 100 });
  res.json(records);
});

export default router;
