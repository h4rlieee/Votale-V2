import '../ui/host-bar.js';
import { $, showError } from '../ui/dom.js';
import { api } from '../ui/api.js';
import { readPhoto, watchCamera } from '../ui/scanner.js';
import { decode } from '../party/looks.js';

const result = $('#result');
let current = '';
let busy = false;

const count = (d) => { $('#count').textContent = `${d.checkedIn} of ${d.confirmed} inside`; };

async function showFace(text) {
  const look = decode(text);
  const img = $('#who');
  img.hidden = true;
  if (!look) return;
  try {
    const { portrait } = await import('../party/portraits.js');
    img.src = portrait(look, { size: 300 });
    img.hidden = false;
  } catch { /* no 3D here; the name is enough */ }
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
    $('#is-member').hidden = !d.member;
    result.className = `result ${d.result}`;
    result.hidden = false;
    await showFace(d.look);
  } catch (err) {
    if (err.status === 401) return location.reload();
    showError(err.message);
  } finally { busy = false; }
}

$('#start').addEventListener('click', async () => {
  showError('');
  if (!navigator.mediaDevices) return showError('The camera only works on a secure (https) address. Scan from a photo or type the code instead.');
  try {
    $('#video').hidden = false;
    await watchCamera($('#video'), check);
    $('#idle').hidden = true;
  } catch {
    $('#video').hidden = true;
    showError('Couldn’t open the camera. Allow camera access for this site, or type the code instead.');
  }
});

$('#photo').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const code = await readPhoto(file);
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
  } catch (err) { showError(err.message); }
});

api('/api/host/count').then(count).catch((err) => showError(err.message));
