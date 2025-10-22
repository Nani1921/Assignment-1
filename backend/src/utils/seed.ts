import express from 'express';
// Support both TS dev (ts-node/tsx) and compiled SDK builds
let expressMiddleware: any;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  expressMiddleware = require('../../../sdks/node/dist/index.js').expressMiddleware;
} catch {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  expressMiddleware = require('../../../sdks/node/src/index.ts').expressMiddleware;
}

export async function startSeedTraffic() {
  const app = express();
  app.use(expressMiddleware({ apiKey: 'dev-api-key', service: 'seed-service' }));
  app.get('/seed/ok', (_req, res) => setTimeout(() => res.status(200).json({ ok: true }), Math.random()*200));
  app.get('/seed/err', (_req, res) => setTimeout(() => res.status(500).json({ ok: false }), Math.random()*300));
  const port = 5055;
  app.listen(port, () => console.log(`Seed app on ${port}`));

  // generate traffic
  setInterval(() => fetch(`http://localhost:${port}/seed/ok`).catch(()=>{}), 800);
  setInterval(() => fetch(`http://localhost:${port}/seed/err`).catch(()=>{}), 5000);
}
