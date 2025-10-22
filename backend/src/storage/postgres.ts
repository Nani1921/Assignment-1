import { IngestEvent } from './store';
import { Pool } from 'pg';

let pool: Pool | null = null;

function getPool(): Pool {
  if (!pool) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
  }
  return pool;
}

export async function pgPersist(event: IngestEvent): Promise<void> {
  const p = getPool();
  await p.query(
    `CREATE TABLE IF NOT EXISTS apimon_events (
      id BIGSERIAL PRIMARY KEY,
      apikey TEXT,
      service TEXT,
      endpoint TEXT,
      method TEXT,
      ts BIGINT,
      latency_ms INT,
      status_code INT,
      success BOOLEAN,
      error_message TEXT
    );`
  );
  await p.query(
    `INSERT INTO apimon_events(apikey, service, endpoint, method, ts, latency_ms, status_code, success, error_message)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [event.apiKey, event.service, event.endpoint, event.method ?? null, event.timestamp, event.latencyMs, event.statusCode, event.success, event.errorMessage ?? null]
  );
}
