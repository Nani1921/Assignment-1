import { IngestEvent } from './store';
import { MongoClient } from 'mongodb';

let client: MongoClient | null = null;

async function getClient(): Promise<MongoClient> {
  if (!client) {
    const uri = process.env.MONGO_URL || 'mongodb://localhost:27017';
    client = new MongoClient(uri);
    await client.connect();
  }
  return client;
}

export async function mongoPersist(event: IngestEvent): Promise<void> {
  const c = await getClient();
  const db = c.db(process.env.MONGO_DB || 'apimon');
  const col = db.collection('events');
  await col.insertOne({
    apiKey: event.apiKey,
    service: event.service,
    endpoint: event.endpoint,
    method: event.method,
    timestamp: event.timestamp,
    latencyMs: event.latencyMs,
    statusCode: event.statusCode,
    success: event.success,
    errorMessage: event.errorMessage,
  });
}
