import { Router } from 'express';
import { z } from 'zod';
import { metricsStore } from '../storage/store';
import { persistEvent } from '../storage/persist';

export const router = Router();

const ingestSchema = z.object({
  apiKey: z.string().min(8),
  service: z.string(),
  endpoint: z.string(),
  method: z.string().optional(),
  timestamp: z.number().optional(),
  latencyMs: z.number().nonnegative(),
  statusCode: z.number().int(),
  success: z.boolean(),
  errorMessage: z.string().optional(),
});

router.post('/', (req, res) => {
  const parsed = ingestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'invalid_payload', details: parsed.error.flatten() });
  }
  const event = { ...parsed.data, timestamp: parsed.data.timestamp ?? Date.now() };
  metricsStore.ingest(event);
  persistEvent(event).catch(() => void 0);
  return res.json({ ok: true });
});
