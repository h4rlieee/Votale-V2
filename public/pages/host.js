import '../ui/host-bar.js';
import { $, ask, h, showError } from '../ui/dom.js';
import { api } from '../ui/api.js';
import { orderRow } from '../ui/order-row.js';

const GROUPS = [
  [['submitted'], 'Payments to check', 'Nothing to check. New payments show up here by themselves.'],
  [['pending'], 'Waiting for payment', 'No open orders.'],
  [['confirmed'], 'Confirmed', 'No confirmed guests yet.'],
  [['expired', 'cancelled'], 'Expired and cancelled', ''],
];
let data = null;
let shown = '';

// Confirming a reported payment is one tap. Everything else gets a question first.
function question(o, action) {
  if (action === 'confirm') return o.status === 'submitted' ? null : ['Confirm without a reported payment?', `${o.name} owes ${o.total}. Only confirm if you’ve received it.`, 'Confirm'];
  if (action === 'reject') return ['Payment not found?', `${o.name} will be asked to check the transfer and send the details again. Their tickets stay held.`, 'Ask them to check'];
  return ['Cancel this order?', o.status === 'confirmed'
    ? `${o.name}’s tickets stop working straight away and go back on sale. Any refund is up to you.`
    : `${o.name}’s tickets go back on sale.`, 'Cancel order'];
}

async function act(order, action, button) {
  if (action === 'member') { location.href = `/host/members#add=${order.id}`; return; }
  const q = question(order, action);
  if (q && !await ask(q)) return;
  button.disabled = true;
  let problem = '';
  try { await api(`/api/host/orders/${order.id}/${action}`, {}); } catch (err) { problem = err.message; }
  shown = '';
  await load();
  showError(problem);
}

function render() {
  const find = $('#search').value.trim().toLowerCase();
  // Skip redraws when nothing changed, so a button doesn't vanish under your finger.
  const key = JSON.stringify(data) + find;
  if (key === shown) return;
  shown = key;

  const stats = { Confirmed: `${data.confirmed} of ${data.capacity}`, 'Still on sale': data.left, Received: data.taken, 'Checked in': data.checkedIn };
  $('#stats').replaceChildren(...Object.entries(stats).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, String(v)))));

  const match = data.orders.filter((o) => [o.name, o.contact, o.ref, o.payer].some((v) => v?.toLowerCase().includes(find)));
  $('#lists').replaceChildren(...GROUPS.flatMap(([statuses, title, empty]) => {
    const rows = match.filter((o) => statuses.includes(o.status));
    if (!rows.length && (find || !empty)) return [];
    return h('section', { class: `group ${statuses[0]}` }, h('h2', {}, `${title} (${rows.length})`),
      rows.length ? h('ul', {}, rows.map((o) => orderRow(o, act))) : h('p', {}, empty));
  }));
  if (find && !match.length) $('#lists').append(h('p', {}, 'No orders match that search.'));
}

async function load() {
  try {
    data = await api('/api/host/summary');
    render();
  } catch (err) {
    if (err.status === 401) return location.reload();
    showError(err.message);
  }
}

$('#search').addEventListener('input', () => data && render());
load();
setInterval(() => { if (!document.hidden) load(); }, 8000);
