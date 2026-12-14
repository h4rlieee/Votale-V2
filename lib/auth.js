// The host's passcode and sign-in cookie.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { join } from 'node:path';
import { HttpError, sha } from './http.js';

const WEEK = 7 * 24 * 3_600_000;

// First run: make a passcode and keep it in .env (git-ignored).
function readPasscode(root) {
  if (process.env.HOST_PASSCODE) return process.env.HOST_PASSCODE;
  const file = join(root, '.env');
  const found = existsSync(file) && readFileSync(file, 'utf8').match(/^HOST_PASSCODE=(.+)$/m)?.[1].trim();
  if (found) return found;
  const made = randomBytes(9).toString('base64url');
  appendFileSync(file, `HOST_PASSCODE=${made}\n`, { mode: 0o600 });
  console.log('Created a host passcode in .env');
  return made;
}

export function createAuth(root, sessions) {
  const passHash = Buffer.from(sha(readPasscode(root)));
  const sessionOf = (req) => req.headers.cookie?.match(/(?:^|;\s*)votale_host=([\w-]+)/)?.[1];
  const cookie = (req, value, age) =>
    ({ 'Set-Cookie': `votale_host=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}` });

  const isHost = (req) => { const s = sessionOf(req); return Boolean(s && sessions.has(sha(s))); };
  return {
    isHost,
    needHost(req) { if (!isHost(req)) throw new HttpError(401, 'Sign in again.'); },
    signIn(req, passcode) {
      if (!timingSafeEqual(Buffer.from(sha(String(passcode ?? ''))), passHash)) throw new HttpError(401, 'That passcode isn’t right.');
      const session = randomBytes(24).toString('base64url');
      sessions.add(sha(session), WEEK);
      return cookie(req, session, WEEK / 1000);
    },
    signOut(req) {
      const s = sessionOf(req);
      if (s) sessions.drop(sha(s));
      return cookie(req, '', 0);
    },
  };
}
