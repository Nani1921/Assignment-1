import fetch from 'node-fetch';
import onFinished from 'on-finished';

export type SdkOptions = {
  baseUrl?: string; // backend URL
  apiKey: string;
  service: string;
  transport?: 'http' | 'ws';
};

export type IngestPayload = {
  apiKey: string;
  service: string;
  endpoint: string;
  method?: string;
  timestamp: number;
  latencyMs: number;
  statusCode: number;
  success: boolean;
  errorMessage?: string;
};

export class ApiMonClient {
  private baseUrl: string;
  private apiKey: string;
  private service: string;

  constructor(opts: SdkOptions) {
    this.baseUrl = opts.baseUrl ?? 'http://localhost:4000';
    this.apiKey = opts.apiKey;
    this.service = opts.service;
  }

  async send(event: Omit<IngestPayload, 'apiKey'|'service'|'timestamp'> & { timestamp?: number }): Promise<void> {
    const payload: IngestPayload = {
      apiKey: this.apiKey,
      service: this.service,
      timestamp: event.timestamp ?? Date.now(),
      endpoint: event.endpoint,
      method: event.method,
      latencyMs: event.latencyMs,
      statusCode: event.statusCode,
      success: event.success,
      errorMessage: event.errorMessage,
    };
    try {
      await fetch(`${this.baseUrl}/api/ingest`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload)
      });
    } catch {}
  }
}

// Express middleware to capture request metrics
export function expressMiddleware(opts: SdkOptions) {
  const client = new ApiMonClient(opts);
  return function(req: any, res: any, next: any) {
    const start = Date.now();
    onFinished(res, (err: any, resp: any) => {
      const latencyMs = Date.now() - start;
      const success = !err && resp.statusCode < 500;
      const endpoint = req.route?.path || req.path || req.originalUrl || 'unknown';
      client.send({
        endpoint,
        method: req.method,
        latencyMs,
        statusCode: resp.statusCode,
        success,
        errorMessage: err?.message,
      }).catch(()=>void 0);
    });
    next();
  };
}
