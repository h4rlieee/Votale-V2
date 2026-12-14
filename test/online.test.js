import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkOnline } from '../lib/online.js';
import { loadConfig } from '../lib/details.js';

const good = { ONLINE: '1', HOST_PASSCODE: 'long-enough-pass', CLIENT_IP_HEADER: 'x-real-ip' };
const disks = (path) => (path === '/' ? 1 : 2);

test('on a host, the site refuses to start without a passcode or a permanent disk', () => {
  checkOnline({}, '/data', () => 1); // at home: no checks
  checkOnline(good, '/data', disks);
  assert.throws(() => checkOnline({ ...good, HOST_PASSCODE: 'short' }, '/data', disks), /HOST_PASSCODE/);
  assert.throws(() => checkOnline({ ...good, HOST_PASSCODE: undefined }, '/data', disks), /HOST_PASSCODE/);
  assert.throws(() => checkOnline(good, '/data', () => 1), /permanent disk/);
});

test('on a host, private details come from a variable', async () => {
  const root = mkdtempSync(join(tmpdir(), 'votale-'));
  copyFileSync(new URL('../details.example.js', import.meta.url), join(root, 'details.example.js'));
  writeFileSync(join(root, 'package.json'), '{"type":"module"}');
  const details = { address: 'A', arrivalNote: 'B', hostContact: 'C', payment: { bank: 'D', accountName: 'E', accountNumber: 'F', qrImage: 'data:image/png;base64,aGk=' } };
  const c = await loadConfig(root, { draft: false }, { ONLINE: '1', VOTALE_DETAILS: JSON.stringify(details) });
  assert.deepEqual([c.address, c.draft, c.payQr.type, String(c.payQr.body)], ['A', false, 'image/png', 'hi']);
  // Nothing set yet: made-up details, the draft warning, and no file written.
  assert.equal((await loadConfig(root, { draft: false }, { ONLINE: '1' })).draft, true);
  assert.equal(existsSync(join(root, 'private')), false);
  await assert.rejects(loadConfig(root, {}, { VOTALE_DETAILS: '{"address":' }), /isn’t complete/);
  await assert.rejects(loadConfig(root, {}, { VOTALE_DETAILS: '{}' }), /Check VOTALE_DETAILS/);
  // At home the image is a file in the private folder.
  mkdirSync(join(root, 'private'));
  writeFileSync(join(root, 'private', 'qr.png'), 'hi');
  writeFileSync(join(root, 'private', 'details.js'), `export default ${JSON.stringify({ ...details, payment: { ...details.payment, qrImage: 'qr.png' } })}`);
  assert.equal(String((await loadConfig(root, {})).payQr.body), 'hi');
  rmSync(root, { recursive: true });
});
