import { $, pageData, showError, copyText, h } from '../ui/dom.js';
import { api } from '../ui/api.js';
import { attach } from '../ui/attach.js';
import { decode } from '../party/looks.js';

const { status } = pageData();
const token = location.pathname.split('/').pop();
const base = `/api/orders/${token}`;

// Put the characters on the tickets, or in the summary while the order is open.
const cards = document.querySelectorAll('.ticket[data-look]');
const faces = document.querySelectorAll('.faces img');
if (cards.length || faces.length) {
  try {
    const { portrait } = await import('../party/portraits.js');
    for (const img of faces) { img.src = portrait(decode(img.dataset.look), { size: 200 }); img.hidden = false; }
    for (const card of cards) $('.ticket-main', card).append(h('img', { class: 'character', alt: '', src: portrait(decode(card.dataset.look), { size: 280 }) }));
  } catch { /* no 3D here; the ticket works without it */ }
}

// New members: remember the code on this device, and let them copy their link.
const code = $('.welcome[data-member]')?.dataset.member;
if (code) {
  localStorage.setItem('votale-member', code);
  $('#member-link').addEventListener('click', (e) => copyText(`${location.origin}/#member=${code}`, e.target, 'Link copied'));
}

document.addEventListener('click', (e) => {
  const value = e.target.closest('[data-copy]');
  if (value) copyText(value.dataset.copy, value.nextElementSibling);
});

const proof = $('.attach') && attach($('.attach'));
$('#paid')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const { payer } = e.target.elements;
  if (!payer.value.trim()) return showError('Enter the name on the account you paid from.', payer);
  if (!proof()) return showError('Attach a screenshot of your transfer.', e.target.elements.proof);
  showError('');
  const button = $('.go', e.target);
  button.disabled = true;
  try {
    await api(`${base}/paid`, { payer: payer.value, proof: proof() });
    location.reload();
  } catch (err) {
    showError(err.message);
    button.disabled = false;
  }
});

$('#cancel')?.addEventListener('click', async () => {
  if (!confirm('Cancel this order and give the tickets back? Don’t do this if you’ve already sent the money.')) return;
  try {
    await api(`${base}/cancel`, {});
    location.reload();
  } catch (err) { showError(err.message); }
});

if (status === 'pending' || status === 'submitted') {
  setInterval(async () => {
    if (document.hidden) return;
    const now = await api(`${base}/status`).catch(() => null);
    if (now && now.status !== status) location.reload();
  }, 5000);
}
