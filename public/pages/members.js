import '../ui/host-bar.js';
import { $, ask, h, showError } from '../ui/dom.js';
import { api } from '../ui/api.js';
import { memberRow } from '../ui/member-row.js';

const dialog = $('#edit');
const form = $('#edit-form');
const formError = (message, input) => showError(message, input, $('.error', form));
let data = null;
let editing = null; // the member being changed, or null for a new one

function openForm(values, member = null) {
  editing = member;
  $('h2', form).textContent = member ? `Edit ${member.name}` : 'Add member';
  for (const name of ['name', 'contact', 'notes']) form.elements[name].value = values[name] ?? '';
  formError('');
  dialog.showModal();
}

async function remove(m) {
  if (!await ask([`Remove ${m.name}?`, 'Their member code stops working and your notes are deleted. Their orders are kept.', 'Remove member'])) return;
  let problem = '';
  try { await api(`/api/host/members/${m.id}/remove`, {}); } catch (err) { problem = err.message; }
  await load();
  if (problem) showError(problem);
}

function render() {
  const { members, repeats } = data;
  $('#repeats').hidden = !repeats.length;
  $('#repeats').replaceChildren(h('h2', {}, `Repeat customers (${repeats.length})`),
    h('p', {}, 'They’ve paid for more than one order and aren’t members yet.'),
    h('ul', {}, repeats.map((r) => h('li', { class: 'row' },
      h('div', { class: 'who' }, h('strong', {}, r.name), h('span', {}, r.contact)),
      h('p', { class: 'meta' }, h('span', {}, `${r.orders} orders, ${r.tickets} tickets`)),
      h('div', { class: 'money' }, h('strong', {}, r.spent)),
      h('div', { class: 'actions' }, h('button', { type: 'button', class: 'soft', onclick: () => openForm(r) }, 'Make member'))))));

  const find = $('#search').value.trim().toLowerCase();
  const rows = members.filter((m) => [m.name, m.contact, m.notes, m.code].some((v) => v.toLowerCase().includes(find)));
  $('.search').hidden = !members.length;
  $('#list').replaceChildren(h('h2', {}, `All members (${members.length})`),
    rows.length ? h('ul', {}, rows.map((m) => memberRow(m, { edit: (x) => openForm(x, x), remove })))
      : h('p', {}, members.length ? 'No members match that search.' : 'No members yet. Add someone here, or choose “Make member” on one of their orders.'));
}

async function load() {
  try {
    data = await api('/api/host/members');
    showError('');
    render();
  } catch (err) {
    if (err.status === 401) return location.reload();
    showError(err.message);
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const { name, contact, notes } = form.elements;
  if (!name.value.trim()) return formError('Enter their name.', name);
  if (contact.value.trim().length < 5) return formError('Enter their phone number or email.', contact);
  const button = $('.go', form);
  button.disabled = true;
  try {
    await api(`/api/host/members${editing ? `/${editing.id}` : ''}`, { name: name.value, contact: contact.value, notes: notes.value });
    dialog.close();
    await load();
  } catch (err) { formError(err.message); }
  button.disabled = false;
});

$('#add').addEventListener('click', () => openForm({}));
$('#edit-close').addEventListener('click', () => dialog.close());
$('#search').addEventListener('input', () => data && render());
await load();

// "Make member" on the Orders page lands here with the order to copy the details from.
const from = location.hash.match(/^#add=(\d+)$/)?.[1];
if (from) {
  history.replaceState(null, '', location.pathname);
  const order = (await api('/api/host/summary').catch(() => null))?.orders.find((o) => o.id === Number(from));
  if (order && !order.isMember) openForm(order);
}
