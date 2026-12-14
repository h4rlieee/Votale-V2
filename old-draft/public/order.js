import { $, api, showError } from './shared.js';

const token = location.pathname.split('/').pop();
const status = $('main').dataset.status;
const base = `/api/orders/${token}`;

document.addEventListener('click', async (e) => {
  const button = e.target.closest('[data-copy]');
  if (!button) return;
  try {
    await navigator.clipboard.writeText(button.dataset.copy);
    button.textContent = 'Copied';
  } catch {
    getSelection().selectAllChildren(button.previousElementSibling);
    button.textContent = 'Selected';
  }
  setTimeout(() => { button.textContent = 'Copy'; }, 1600);
});

$('#paid')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const { payer, paymentRef } = e.target.elements;
  if (!payer.value.trim()) return showError('Enter the name on the account you paid from.', payer);
  const button = $('.primary', e.target);
  button.disabled = true;
  try {
    await api(`${base}/paid`, { payer: payer.value, paymentRef: paymentRef.value });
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
