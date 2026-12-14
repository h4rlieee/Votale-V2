import http from 'node:http';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import settings from './config.js';
import { loadConfig } from './lib/details.js';
import { checkOnline } from './lib/online.js';
import { createStore, StoreError } from './lib/store/index.js';
import { createAuth } from './lib/auth.js';
import { createFormat } from './lib/format.js';
import { HttpError, createLimiter, json, send } from './lib/http.js';
import { isFile, serveFile } from './lib/files.js';
import { pageRoutes } from './lib/routes/pages.js';
import { orderRoutes } from './lib/routes/orders.js';
import { memberRoutes } from './lib/routes/members.js';
import { hostRoutes } from './lib/routes/host.js';
import { messageView } from './lib/views/layout.js';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT || 8180);
const HOST = process.env.HOST || '127.0.0.1';
const dataDir = process.env.DATA_DIR || join(ROOT, 'data');
mkdirSync(dataDir, { recursive: true });
checkOnline(process.env, dataDir);

const config = await loadConfig(ROOT, settings, process.env);
const store = createStore(join(dataDir, 'votale.db'), config);
const app = { config, store, format: createFormat(config), auth: createAuth(ROOT, store.sessions), limit: createLimiter() };
const health = ['GET', /^\/health$/, (req, res) => json(res, {})]; // hosts ask this to see that the site is up
const routes = [health, ...pageRoutes(app), ...orderRoutes(app), ...memberRoutes(app), ...hostRoutes(app)];

function fail(res, path, err) {
  const known = err instanceof StoreError || err instanceof HttpError;
  if (!known) console.error(err);
  const status = err.status || (err.kind === 'missing' ? 404 : err instanceof StoreError ? 409 : 500);
  const message = known ? err.message : 'Something broke on our side. Try again.';
  if (path.startsWith('/api/')) return json(res, { error: message, kind: err.kind, availability: err.availability }, status);
  send(res, status, status === 404 ? messageView(config, 'Nothing here', 'That page doesn’t exist.') : messageView(config, 'Something went wrong', message));
}

const server = http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try {
    if (req.method === 'GET' && isFile(path)) return await serveFile(ROOT, req, res, path, config);
    for (const [method, pattern, handler] of routes) {
      const m = req.method === method && path.match(pattern);
      if (m) return await handler(req, res, ...m.slice(1));
    }
    throw new HttpError(404, 'Not found.');
  } catch (err) {
    fail(res, path, err);
  }
}).listen(PORT, HOST, () => console.log(`Votale is running at http://localhost:${PORT} (host side: /host)`));

// Hosts stop the old copy with this signal when you publish a new one. Finish what's under way, then leave.
process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
  server.closeIdleConnections();
  setTimeout(() => process.exit(0), 5000).unref();
});
