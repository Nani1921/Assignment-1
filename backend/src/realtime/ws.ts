import type { WebSocketServer } from 'ws';
import { metricsStore } from '../storage/store';

type Client = { send: (data: string) => void };

export function setupRealtime(wss: WebSocketServer): void {
  const broadcast = () => {
    const payload = JSON.stringify({ type: 'live_metrics', data: metricsStore.getLiveMetrics() });
    wss.clients.forEach((client: any) => {
      if (client.readyState === 1) {
        (client as Client).send(payload);
      }
    });
  };

  setInterval(broadcast, 2000);

  wss.on('connection', (ws) => {
    ws.send(JSON.stringify({ type: 'welcome' }));
  });
}
