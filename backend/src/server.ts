import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Server as IOServer } from 'socket.io';
import { sequelize } from './storage/db';
import metricsRouter from './routes/metrics';
import aggregationsRouter from './routes/aggregations';
import insightsRouter from './routes/insights';
import { getAggregatedMetrics } from './services/aggregation';
import { scheduleAlerts } from './services/alerts';
import { logger } from './utils/logger';

const app = express();
const server = http.createServer(app);
const io = new IOServer(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.set('io', io);

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const limiter = rateLimit({ windowMs: 60 * 1000, max: 600 });
app.use(limiter);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/metrics', metricsRouter);
app.use('/api/aggregations', aggregationsRouter);
app.use('/api/insights', insightsRouter);

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

async function start() {
  try {
    await sequelize.sync();
    server.listen(PORT, () => {
      logger.info(`Server listening on :${PORT}`);
    });

    // Periodically broadcast aggregated metrics over WebSocket
    const broadcastIntervalMs = 5000;
    setInterval(async () => {
      try {
        const aggregates = await getAggregatedMetrics(null, 5);
        io.emit('aggregates', aggregates);
      } catch (err) {
        logger.error('Failed to broadcast aggregates', { err });
      }
    }, broadcastIntervalMs).unref();

    // Schedule anomaly detection + alerting
    scheduleAlerts(io);
  } catch (err) {
    logger.error('Failed to start server', { err });
    process.exit(1);
  }
}

void start();
