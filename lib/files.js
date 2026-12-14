// Serves our own browser files, a short list of things from installed packages, and the payment QR image.
// Nothing else in the private folder can be reached.
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { HttpError, sendFile } from './http.js';

const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const PACKAGES = {
  '/fonts/archivo.woff2': '@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2',
  '/vendor/jsqr.js': 'jsqr/dist/jsQR.js',
  '/vendor/three/three.module.js': 'three/build/three.module.js',
  '/vendor/three/three.core.js': 'three/build/three.core.js',
  '/vendor/three/addons/utils/BufferGeometryUtils.js': 'three/examples/jsm/utils/BufferGeometryUtils.js',
  '/vendor/three/addons/geometries/RoundedBoxGeometry.js': 'three/examples/jsm/geometries/RoundedBoxGeometry.js',
};

export const PAY_QR = '/pay-qr';
export const isFile = (path) => path === PAY_QR || Boolean(PACKAGES[path]) || path.startsWith('/assets/');

export async function serveFile(root, req, res, path, config) {
  if (path === PAY_QR) {
    const image = config.payment.qrImage;
    const type = image && TYPES[extname(image).toLowerCase()];
    if (!type) throw new HttpError(404, 'Not found.');
    return sendFile(req, res, await readFile(join(root, 'private', image)), type, 'no-cache');
  }
  const home = join(root, PACKAGES[path] ? 'node_modules' : 'public') + sep;
  const file = normalize(join(home, PACKAGES[path] ?? path.slice('/assets/'.length)));
  const type = TYPES[extname(file)];
  const body = file.startsWith(home) && type ? await readFile(file).catch(() => null) : null;
  if (!body) throw new HttpError(404, 'Not found.');
  sendFile(req, res, body, type, PACKAGES[path] ? 'public, max-age=86400' : 'no-cache');
}
