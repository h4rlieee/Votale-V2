import { $, api, showError, bindLogout } from './shared.js';

const video = $('#video');
const result = $('#result');
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
let last = { code: '', seen: 0 };
let busy = false;
let current = '';

const count = (d) => { $('#count').textContent = `${d.checkedIn} of ${d.confirmed} inside`; };

function read(source, w, h) {
  const scale = Math.min(1, 1000 / Math.max(w, h));
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return window.jsQR(img.data, img.width, img.height)?.data;
}

async function check(code) {
  if (busy) return;
  busy = true;
  showError('');
  try {
    const d = await api('/api/host/checkin', { code });
    count(d);
    current = d.code;
    const [title, text] = {
      in: [d.name, d.party > 1 ? `Let them in. ${d.inside} of ${d.party} from this order are inside.` : 'Let them in.'],
      used: ['Already used', `${d.name}’s ticket was checked in at ${d.at}.`],
      unknown: ['Not a valid ticket', 'It may be cancelled, or it isn’t for this party.'],
    }[d.result];
    $('h2', result).textContent = title;
    $('p', result).textContent = text;
    $('#undo').hidden = d.result === 'unknown';
    result.className = `result ${d.result}`;
    result.hidden = false;
    navigator.vibrate?.(d.result === 'in' ? 60 : [80, 60, 80]);
  } catch (err) {
    if (err.status === 401) return location.reload();
    last = { code: '', seen: 0 };
    showError(err.message);
  } finally { busy = false; }
}

function loop() {
  if (video.readyState === video.HAVE_ENOUGH_DATA && !busy) {
    const code = read(video, video.videoWidth, video.videoHeight);
    if (code) {
      // A phone held in front of the camera is read many times a second; count it once.
      const same = code === last.code && Date.now() - last.seen < 4000;
      last = { code, seen: Date.now() };
      if (!same) check(code);
    }
  }
  setTimeout(() => requestAnimationFrame(loop), 120);
}

$('#start').addEventListener('click', async () => {
  showError('');
  if (!navigator.mediaDevices) return showError('The camera only works on a secure (https) address. Scan from a photo or type the code instead.');
  try {
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    video.hidden = false;
    $('#idle').hidden = true;
    await video.play();
    loop();
  } catch {
    showError('Couldn’t open the camera. Allow camera access for this site, or type the code instead.');
  }
});

$('#photo').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const img = await createImageBitmap(file);
    const code = read(img, img.width, img.height);
    if (code) check(code);
    else showError('No QR code found in that photo. Get closer and try again.');
  } catch { showError('Couldn’t open that photo.'); }
});

$('#manual').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { code } = e.target.elements;
  if (!code.value.trim()) return showError('Type the code printed under the QR.', code);
  await check(code.value);
  code.value = '';
});

$('#undo').addEventListener('click', async () => {
  try {
    count(await api('/api/host/checkin/undo', { code: current }));
    result.hidden = true;
    last = { code: '', seen: 0 };
  } catch (err) { showError(err.message); }
});

bindLogout();
api('/api/host/summary').then(count).catch((err) => showError(err.message));
