// The payment screenshot: pick one, see it, and get it ready to send.
import { $, showError } from './dom.js';

const PIXELS = 2_500_000; // plenty to read, quick to send

// Redrawing the picture shrinks it and drops hidden data, such as where a photo was taken.
async function shrink(file) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, Math.sqrt(PIXELS / (img.width * img.height)), 8000 / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}

// Returns a function that gives the chosen picture, or '' if there isn't one yet.
export function attach(root) {
  const input = $('input', root);
  let picture = '';
  input.addEventListener('change', async () => {
    const [file] = input.files;
    if (!file) return; // they closed the picker: keep what was there
    try {
      picture = await shrink(file);
      showError('');
    } catch {
      picture = '';
      showError('That file isn’t a picture we can read. Attach a screenshot.', input);
    }
    const img = $('img', root);
    img.hidden = !picture;
    if (picture) img.src = picture;
    $('span', root).textContent = picture ? 'Change screenshot' : 'Attach screenshot';
  });
  return () => picture.split(',')[1] ?? '';
}
