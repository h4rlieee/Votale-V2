// Checks for when the site runs on a host (ONLINE=1, set in the Dockerfile).
// Each one stops the server, because the alternative is losing orders or locking you out without any sign of it.
import { statSync } from 'node:fs';

export function checkOnline(env, dataDir, diskOf = (path) => statSync(path).dev) {
  if (!env.ONLINE) return;
  if ((env.HOST_PASSCODE ?? '').length < 12) {
    throw new Error('Set HOST_PASSCODE in your host’s variables, at least 12 characters long. It’s what you sign in with at /host.');
  }
  if (diskOf(dataDir) === diskOf('/')) {
    throw new Error(`Attach a permanent disk (volume) at ${dataDir}. Without one, every order is lost when the site restarts.`);
  }
  if (!env.CLIENT_IP_HEADER) console.warn('CLIENT_IP_HEADER isn’t set, so all visitors share one spam limit. See HOSTING.md.');
}
