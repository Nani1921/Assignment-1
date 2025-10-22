import Pino from 'pino';
import { IngestEvent } from './store';
import { pgPersist } from './postgres';
import { mongoPersist } from './mongo';

const logger = Pino({ name: 'persist' });

// Simple pluggable persistence with environment-driven adapter.
// For this initial version, we log to console. Optionally extend to Mongo/Postgres.

export async function persistEvent(event: IngestEvent): Promise<void> {
  const driver = process.env.DB_DRIVER; // 'mongo' | 'postgres' | 'none'
  if (!driver || driver === 'none') {
    logger.debug({ event }, 'persist noop');
    return;
  }
  if (driver === 'mongo') {
    try { await mongoPersist(event); } catch (e) { logger.error(e, 'mongo persist failed'); }
    return;
  }
  if (driver === 'postgres') {
    try { await pgPersist(event); } catch (e) { logger.error(e, 'postgres persist failed'); }
    return;
  }
}
