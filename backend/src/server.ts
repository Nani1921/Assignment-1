import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { WebSocketServer } from 'ws';
import { router as ingestRouter } from './routes/ingest';
import { router as metricsRouter } from './routes/metrics';
import { router as anomalyRouter } from './routes/anomaly';
import { router as forecastRouter } from './routes/forecast';
import { setupRealtime } from './realtime/ws';
import { startAnomalyScheduler } from './anomaly/scheduler';
import { startSeedTraffic } from './utils/seed';

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));

app.use('/api/ingest', ingestRouter);
app.use('/api/metrics', metricsRouter);
app.use('/api/anomaly', anomalyRouter);
app.use('/api/forecast', forecastRouter);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
setupRealtime(wss);

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Backend listening on http://localhost:${PORT}`);
});

startAnomalyScheduler();

if (process.env.SEED_TRAFFIC === '1') {
  startSeedTraffic().catch(() => void 0);
}
