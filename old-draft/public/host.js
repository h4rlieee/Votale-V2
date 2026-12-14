import { $, api, showError, h, bindLogout } from './shared.js';

const GROUPS = [
  ['submitted', 'Payments to check', 'Nothing to check. New payments show up here by themselves.'],
  ['pending', 'Waiting for payment', 'No open orders.'],
  ['confirmed', 'Confirmed', 'No confirmed guests yet.'],
  ['closed', 'Expired and cancelled', ''],
];
let data = null;
let shown = '';

const ask = (title, text, yes) => new Promise((done) => {
  const dialog = $('#ask');
  $('h2', dialog).textContent = title;
  $('p', dialog).textContent = text;
  $('.primary', dialog).textContent = yes;
  dialog.returnValue = 'no';
  dialog.addEventListener('close', () => done(dialog.returnValue === 'yes'), { once: true });
  dialog.showModal();
});

async function act(order, action, button) {
  const copy = {
    reject: ['Payment not found?', `${order.name} will be asked to check the transfer and send the details again. Their tickets stay held.`, 'Ask them to check'],
    cancel: ['Cancel this order?', order.status === 'confirmed'
      ? `${order.name}’s tickets stop working straight away and go back on sale. Any refund is up to you.`
      : `${order.name}’s tickets go back on sale.`, 'Cancel order'],
  }[action];
  if (action === 'confirm' && order.status !== 'submitted') {
    if (!await ask('Confirm without a reported payment?', `${order.name} owes ${order.total}. Only confirm if you’ve received it.`, 'Confirm')) return;
  } else if (copy && !await ask(...copy)) return;
  button.disabled = true;
  try {
    await api(`/api/host/orders/${order.id}/${action}`, {});
    showError('');
  } catch (err) { showError(err.message); }
  shown = '';
  await load();
}

async function copyLink(order, button) {
  const url = `${location.origin}/order/${order.token}`;
  try { await navigator.clipboard.writeText(url); button.textContent = 'Link copied'; } catch { prompt('Copy this link:', url); }
  setTimeout(() => { button.textContent = 'Copy guest link'; }, 1600);
}

function row(o) {
  const qty = o.early + o.regular;
  const facts = {
    submitted: [`paid by ${o.payer}`, o.paymentRef && `bank no. ${o.paymentRef}`, `reported ${o.submitted}`],
    pending: [o.rejected && 'their last payment wasn’t found', `held until ${o.expires}`],
    confirmed: [`${o.inside} of ${qty} checked in`],
    expired: [`expired ${o.expires}`],
    cancelled: ['cancelled'],
  }[o.status];
  const button = (label, action, cls) => h('button', { type: 'button', class: cls, onclick: (e) => act(o, action, e.target) }, label);
  return h('li', { class: 'order-row' },
    h('div', { class: 'who' }, h('strong', {}, o.name), h('span', {}, o.contact)),
    h('div', { class: 'money' }, h('strong', {}, o.total), h('span', { class: 'ref' }, o.ref)),
    h('p', { class: 'meta' }, [`${qty} ticket${qty === 1 ? '' : 's'}`, ...facts].filter(Boolean).join(', ')),
    h('div', { class: 'actions' },
      o.status !== 'confirmed' && button('Confirm', 'confirm', o.status === 'submitted' ? 'primary' : 'secondary'),
      o.status === 'submitted' && button('Not found', 'reject', 'secondary'),
      !['cancelled', 'expired'].includes(o.status) && button('Cancel', 'cancel', 'quiet'),
      h('button', { type: 'button', class: 'quiet', onclick: (e) => copyLink(o, e.target) }, 'Copy guest link')));
}

function render() {
  const find = $('#search').value.trim().toLowerCase();
  // Skip redraws when nothing changed, so a button doesn't vanish under your finger.
  const key = JSON.stringify(data) + find;
  if (key === shown) return;
  shown = key;

  const stat = (label, value) => h('div', {}, h('dt', {}, label), h('dd', {}, value));
  $('#stats').replaceChildren(
    stat('Confirmed', `${data.confirmed} of ${data.capacity}`),
    stat('Still on sale', String(data.left)),
    stat('Received', data.taken),
    stat('Checked in', String(data.checkedIn)));

  const match = data.orders.filter((o) => [o.name, o.contact, o.ref, o.payer].some((v) => v?.toLowerCase().includes(find)));
  $('#lists').replaceChildren(...GROUPS.flatMap(([id, title, empty]) => {
    const rows = match.filter((o) => (id === 'closed' ? ['expired', 'cancelled'].includes(o.status) : o.status === id));
    if (!rows.length && (find || !empty)) return [];
    return h('section', { class: `group ${id}` },
      h('h2', {}, title, h('span', {}, ` ${rows.length}`)),
      rows.length ? h('ul', {}, rows.map(row)) : h('p', { class: 'fine' }, empty));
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
bindLogout();
load();
setInterval(() => { if (!document.hidden) load(); }, 8000);
