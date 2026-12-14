// Payment screenshots. The browser turns every picture into a small JPEG before sending it (public/ui/attach.js),
// so that's the only kind accepted here.
import { HttpError } from './http.js';

const MAX = 3_000_000; // bytes
export const MAX_REQUEST = Math.ceil(MAX * 1.4); // sent as base64, which is a third bigger

export function readProof(value) {
  if (typeof value !== 'string' || !value) throw new HttpError(400, 'Attach a screenshot of your transfer.');
  const image = Buffer.from(value, 'base64');
  if (image.length > MAX) throw new HttpError(413, 'That screenshot is too big. Try a smaller one.');
  if (image.length < 100 || image.readUIntBE(0, 3) !== 0xffd8ff) throw new HttpError(400, 'That file isn’t a picture we can read. Attach a screenshot.');
  return image;
}
