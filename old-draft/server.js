import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, mkdirSync, readFileSync, appendFileSync } from 'node:fs';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { extname, join, basename } from 'node:path';
import config from './config.js';
import { createStore, StoreError } from './lib/store.js';
import { homeView, orderView, messageView, loginView, hostView, doorView, formats } from './lib/views.js';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT || 8180);
const HOST = process.env.HOST || '127.0.0.1';
const SESSION_MS = 7 * 24 * 3_600_000;

const sha = (s) => createHash('sha256').update(s).digest('hex');

// First run: make a host passcode and keep it in .env (git-ignored).
function hostPasscode() {
  if (process.env.HOST_PASSCODE) return process.env.HOST_PASSCODE;
  const file = join(ROOT, '.env');
  const found = existsSync(file) && readFileSync(file, 'utf8').match(/^HOST_PASSCODE=(.+)$/m)?.[1].trim();
  if (found) return found;
  const made = randomBytes(9).toString('base64url');
  appendFileSync(file, `HOST_PASSCODE=${made}\n`, { mode: 0o600 });
  console.log('Created a host passcode in .env');
  return made;
}
const passHash = Buffer.from(sha(hostPasscode()));

const dataDir = process.env.DATA_DIR || join(ROOT, 'data');
mkdirSync(dataDir, { recursive: true });
const store = createStore(join(dataDir, 'votale.db'), config);
const f = formats(config);

const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const MODULES = {
  '/fonts/anybody.woff2': '@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2',
  '/fonts/schibsted.woff2': '@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2',
  '/vendor/jsqr.js': 'jsqr/dist/jsQR.js',
};

const hits = new Map();
function limit(key, max, windowMs) {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) throw new HttpError(429, 'Too many tries. Wait a few minutes and try again.');
  recent.push(now);
  hits.set(key, recent);
}
setInterval(() => { for (const [k, v] of hits) if (Date.now() - v.at(-1) > 3_600_000) hits.delete(k); }, 600_000).unref();

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function send(res, status, body, type = 'text/html; charset=utf-8', headers = {}) {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(self)',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'",
    ...headers,
  });
  res.end(body);
}
const json = (res, data, status = 200, headers) => send(res, status, JSON.stringify(data), 'application/json', headers);

async function readJson(req) {
  if (!req.headers['content-type']?.startsWith('application/json')) throw new HttpError(415, 'Expected JSON.');
  const origin = req.headers.origin;
  if (origin && new URL(origin).host !== req.headers.host) throw new HttpError(403, 'Wrong origin.');
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 10_000) throw new HttpError(413, 'Too much data.');
  }
  try { return JSON.parse(raw || '{}') ?? {}; } catch { throw new HttpError(400, 'Could not read that.'); }
}

const text = (v, max) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const sessionOf = (req) => req.headers.cookie?.match(/(?:^|;\s*)votale_host=([\w-]+)/)?.[1];
const isHost = (req) => { const s = sessionOf(req); return Boolean(s && store.hasSession(sha(s))); };
const needHost = (req) => { if (!isHost(req)) throw new HttpError(401, 'Sign in again.'); };

// A leading = + - @ would run as a formula when the guest list is opened in a spreadsheet.
const csv = (v) => `"${String(v ?? '').replace(/^[=+\-@\t]/, "'$&").replaceAll('"', '""')}"`;

const routes = [
  ['GET', /^\/$/, (req, res) => send(res, 200, homeView(config, store.availability(), store.litWindows()))],

  ['GET', /^\/order\/([\w-]+)$/, async (req, res, token) => {
    const order = store.byToken(token);
    if (!order) return send(res, 404, messageView(config, 'No order here', 'Check that you copied the whole link.'));
    send(res, 200, await orderView(config, order, store.ticketsFor(order.id), store.litWindows()));
  }],
  ['GET', /^\/host$/, (req, res) => send(res, 200, isHost(req) ? hostView(config) : loginView(config))],
  ['GET', /^\/host\/door$/, (req, res) => send(res, 200, isHost(req) ? doorView(config) : loginView(config))],

  ['POST', /^\/api\/orders$/, async (req, res) => {
    const b = await readJson(req);
    const name = text(b.name, 80), contact = text(b.contact, 120);
    if (!name) throw new HttpError(400, 'Enter your name.');
    if (contact.length < 5) throw new HttpError(400, 'Enter a phone number or email.');
    if (!Number.isInteger(b.qty) || b.qty < 1 || b.qty > config.maxPerOrder) throw new HttpError(400, `Choose between 1 and ${config.maxPerOrder} tickets.`);
    limit(`order:${req.socket.remoteAddress}`, 10, 3_600_000);
    json(res, { token: store.createOrder({ name, contact, qty: b.qty, expectedCents: b.expectedCents }) }, 201);
  }],
  ['GET', /^\/api\/orders\/([\w-]+)\/status$/, (req, res, token) => {
    const order = store.byToken(token);
    if (!order) throw new HttpError(404, 'No such order.');
    json(res, { status: order.status });
  }],
  ['POST', /^\/api\/orders\/([\w-]+)\/paid$/, async (req, res, token) => {
    const b = await readJson(req);
    const payer = text(b.payer, 80);
    if (!payer) throw new HttpError(400, 'Enter the name on the account you paid from.');
    store.submitPayment(token, { payer, paymentRef: text(b.paymentRef, 80) });
    json(res, {});
  }],
  ['POST', /^\/api\/orders\/([\w-]+)\/cancel$/, async (req, res, token) => {
    await readJson(req);
    store.guestCancel(token);
    json(res, {});
  }],

  ['POST', /^\/api\/host\/login$/, async (req, res) => {
    const b = await readJson(req);
    limit(`login:${req.socket.remoteAddress}`, 10, 900_000);
    if (!timingSafeEqual(Buffer.from(sha(String(b.passcode ?? ''))), passHash)) throw new HttpError(401, 'That passcode isn’t right.');
    const session = randomBytes(24).toString('base64url');
    store.addSession(sha(session), SESSION_MS);
    const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
    json(res, {}, 200, { 'Set-Cookie': `votale_host=${session}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_MS / 1000}${secure}` });
  }],
  ['POST', /^\/api\/host\/logout$/, async (req, res) => {
    await readJson(req);
    const s = sessionOf(req);
    if (s) store.dropSession(sha(s));
    json(res, {}, 200, { 'Set-Cookie': 'votale_host=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' });
  }],
  ['GET', /^\/api\/host\/summary$/, (req, res) => {
    needHost(req);
    const s = store.summary();
    json(res, {
      ...s,
      capacity: config.capacity,
      taken: f.money(s.takenCents),
      orders: s.orders.map((o) => ({
        id: o.id, token: o.token, ref: o.ref, name: o.name, contact: o.contact, status: o.status,
        early: o.early, regular: o.regular, payer: o.payer, paymentRef: o.payment_ref, rejected: Boolean(o.rejected),
        total: f.money(o.total_cents),
        created: f.stamp(o.created_at),
        expires: o.expires_at && f.stamp(o.expires_at),
        submitted: o.submitted_at && f.stamp(o.submitted_at),
        inside: o.tickets.filter((t) => t.checked_in_at).length,
      })),
    });
  }],
  ['POST', /^\/api\/host\/orders\/(\d+)\/(confirm|reject|cancel)$/, async (req, res, id, action) => {
    needHost(req);
    await readJson(req);
    ({ confirm: store.confirm, reject: store.reject, cancel: store.hostCancel })[action](Number(id));
    json(res, {});
  }],
  ['POST', /^\/api\/host\/checkin$/, async (req, res) => {
    needHost(req);
    const out = store.checkIn((await readJson(req)).code ?? '');
    const s = store.summary();
    json(res, { ...out, at: out.at && f.time(out.at), checkedIn: s.checkedIn, confirmed: s.confirmed });
  }],
  ['POST', /^\/api\/host\/checkin\/undo$/, async (req, res) => {
    needHost(req);
    store.undoCheckIn(String((await readJson(req)).code ?? ''));
    const s = store.summary();
    json(res, { checkedIn: s.checkedIn, confirmed: s.confirmed });
  }],
  ['GET', /^\/api\/host\/guests\.csv$/, (req, res) => {
    needHost(req);
    const rows = [['Name', 'Contact', 'Order', 'Ticket code', 'Type', 'Checked in']];
    for (const o of store.summary().orders) for (const t of o.tickets) {
      rows.push([o.name, o.contact, o.ref, t.code, t.tier === 'early' ? 'Early bird' : 'Regular', t.checked_in_at ? f.stamp(t.checked_in_at) : '']);
    }
    send(res, 200, '﻿' + rows.map((r) => r.map(csv).join(',')).join('\r\n'), 'text/csv; charset=utf-8', { 'Content-Disposition': 'attachment; filename="votale-guests.csv"' });
  }],
];

const server = http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try {
    if (req.method === 'GET' && (MODULES[path] || path.startsWith('/assets/'))) {
      const file = MODULES[path] ? join(ROOT, 'node_modules', MODULES[path]) : join(ROOT, 'public', basename(path));
      const body = await readFile(file).catch(() => null);
      if (!body) throw new HttpError(404, 'Not found.');
      return send(res, 200, body, TYPES[extname(file)] || 'application/octet-stream', { 'Cache-Control': MODULES[path] ? 'public, max-age=86400' : 'no-cache' });
    }
    for (const [method, pattern, handler] of routes) {
      const m = req.method === method && path.match(pattern);
      if (m) return await handler(req, res, ...m.slice(1));
    }
    throw new HttpError(404, 'Not found.');
  } catch (err) {
    const known = err instanceof StoreError || err instanceof HttpError;
    if (!known) console.error(err);
    const status = err.status || (err.kind === 'missing' ? 404 : err instanceof StoreError ? 409 : 500);
    const message = known ? err.message : 'Something broke on our side. Try again.';
    if (path.startsWith('/api/')) return json(res, { error: message, kind: err.kind, availability: err.availability }, status);
    send(res, status, messageView(config, status === 404 ? 'Nothing here' : 'Something went wrong', status === 404 ? 'That page doesn’t exist.' : message));
  }
});

server.listen(PORT, HOST, () => console.log(`Votale is running at http://localhost:${PORT} (host side: /host)`));
