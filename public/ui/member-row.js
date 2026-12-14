// One member, with the orders they've made so far.
import { h, copyText } from './dom.js';

const STATUS = { pending: 'not paid', submitted: 'payment to check', confirmed: 'paid', expired: 'expired', cancelled: 'cancelled' };
const times = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const history = (m) => h('details', {},
  h('summary', {}, `Order history (${m.orders.length})`),
  h('ul', {}, m.orders.map((o) => h('li', {},
    h('span', {}, `${o.event}, ${o.date}`), h('span', {}, o.split), h('span', {}, o.total),
    h('span', {}, STATUS[o.status] + (o.inside ? `, ${o.inside} checked in` : ''))))));

export function memberRow(m, { edit, remove }) {
  const button = (label, fn) => h('button', { type: 'button', class: 'link', onclick: fn }, label);
  return h('li', { class: 'row' },
    h('div', { class: 'who' }, h('strong', {}, m.name), h('span', {}, m.contact)),
    h('p', { class: 'meta' }, h('span', {}, times(m.tickets, 'ticket') + ' bought' + (m.attended ? `, came to ${times(m.attended, 'party', 'parties')}` : '')), h('span', {}, `${m.signedUp ? 'Signed up' : 'Added by you'} ${m.since}`)),
    h('div', { class: 'money' }, h('strong', {}, m.spent), h('span', {}, m.code)),
    m.notes && h('p', { class: 'notes' }, m.notes),
    m.orders.length > 0 && history(m),
    h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'soft', onclick: (e) => copyText(`${location.origin}/#member=${m.code}`, e.target, 'Link copied') }, 'Copy member link'),
      button('Edit', () => edit(m)), button('Remove', () => remove(m))));
}
