// The plumbing: responses, request bodies, rate limits.
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';

export const sha = (s) => createHash('sha256').update(s).digest('hex');

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// Lets the browser find the 3D library by name. Its hash is the only inline script the page allows.
export const IMPORT_MAP = JSON.stringify({ imports: { three: '/vendor/three/three.module.js', 'three/addons/': '/vendor/three/addons/' } });
const mapHash = createHash('sha256').update(IMPORT_MAP).digest('base64');

const HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(self)',
  'Content-Security-Policy': `default-src 'self'; script-src 'self' 'sha256-${mapHash}'; img-src 'self' data: blob:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'`,
};

export function send(res, status, body, type = 'text/html; charset=utf-8', headers = {}) {
  res.writeHead(status, { ...HEADERS, 'Content-Type': type, ...headers });
  res.end(body);
}
export const json = (res, data, status = 200, headers) => send(res, status, JSON.stringify(data), 'application/json', headers);

const zipped = new Map();
export function sendFile(req, res, body, type, cache) {
  const headers = { 'Cache-Control': cache, Vary: 'Accept-Encoding' };
  if (!/javascript|css|svg/.test(type) || !/\bgzip\b/.test(req.headers['accept-encoding'] || '')) return send(res, 200, body, type, headers);
  const key = sha(body);
  if (!zipped.has(key)) zipped.set(key, gzipSync(body));
  send(res, 200, zipped.get(key), type, { ...headers, 'Content-Encoding': 'gzip' });
}

export async function readJson(req, max = 10_000) {
  if (!req.headers['content-type']?.startsWith('application/json')) throw new HttpError(415, 'Expected JSON.');
  const { origin, host } = req.headers;
  if (origin && URL.parse(origin)?.host !== host) throw new HttpError(403, 'Wrong origin.');
  req.setEncoding('utf8'); // keeps letters whole when one is split between chunks
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > max) throw new HttpError(413, 'Too much data.');
  }
  try { return JSON.parse(raw || '{}') ?? {}; } catch { throw new HttpError(400, 'Could not read that.'); }
}

export const text = (v, max) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');

// Who is asking, for spam limits. On a host every request comes from the host's own proxy, which passes the real
// address along in a header. Only name a header here that the host always sets itself: visitors can fake the rest.
const header = process.env.CLIENT_IP_HEADER?.toLowerCase();
export const visitor = (req) => (header && req.headers[header]) || req.socket.remoteAddress;

export function createLimiter() {
  const hits = new Map();
  setInterval(() => { for (const [k, v] of hits) if (Date.now() - v.at(-1) > 3_600_000) hits.delete(k); }, 600_000).unref();
  return (key, max, windowMs) => {
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) throw new HttpError(429, 'Too many tries. Wait a few minutes and try again.');
    hits.set(key, [...recent, now]);
  };
}
