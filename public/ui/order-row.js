// One order in the host's list.
import { h, copyText } from './dom.js';

const facts = (o) => ({
  submitted: [`paid by ${o.payer}`, o.paymentRef && `bank no. ${o.paymentRef}`, `reported ${o.submitted}`],
  pending: [o.rejected && 'their last payment wasn’t found', `held until ${o.expires}`],
  confirmed: [`${o.inside} of ${o.qty} checked in`],
  expired: [`expired ${o.expires}`],
  cancelled: ['cancelled'],
}[o.status].filter(Boolean));

const tag = (o) => (o.isMember ? 'Member' : o.joining ? 'Wants to join' : o.before ? 'Repeat customer' : '');

export function orderRow(o, act) {
  const button = (label, action, cls) => h('button', { type: 'button', class: cls, onclick: (e) => act(o, action, e.target) }, label);
  return h('li', { class: 'row' },
    h('div', { class: 'who' }, h('strong', {}, o.name, tag(o) && h('span', { class: 'tag' }, tag(o))), h('span', {}, o.contact)),
    h('p', { class: 'meta' }, h('span', {}, o.split), h('span', {}, facts(o).join(', '))),
    h('div', { class: 'money' }, h('strong', {}, o.total), h('span', {}, o.ref)),
    h('div', { class: 'actions' },
      o.status !== 'confirmed' && button('Confirm', 'confirm', o.status === 'submitted' ? 'go' : 'soft'),
      o.status === 'submitted' && button('Not found', 'reject', 'soft'),
      !o.isMember && !(o.joining && o.status !== 'confirmed') && button('Make member', 'member', 'link'),
      h('button', { type: 'button', class: 'link', onclick: (e) => copyText(`${location.origin}/order/${o.token}`, e.target, 'Link copied') }, 'Copy guest link'),
      !['cancelled', 'expired'].includes(o.status) && button('Cancel order', 'cancel', 'link')));
}
