import QRCode from 'qrcode';
import { PAY_QR } from '../files.js';
import { page, topBar, esc, data } from './layout.js';
import { describe } from '../../public/shared/quote.js';
import { NO_LOOK } from '../../public/party/looks.js';

const TIERS = { member: ', member', early: ', early bird', regular: '' };

// The value itself is the button. Pressing it copies it.
const copyRow = (label, value, copy = value) => `
  <div><dt>${label}</dt><dd><button type="button" class="copy" data-copy="${esc(copy)}" aria-label="${esc(value)}, copy ${label.toLowerCase()}">${esc(value)}</button>
  <span class="copied" role="status"></span></dd></div>`;

const pending = ({ config, f, order, total, help }) => `
  <h1>Pay ${total}</h1>
  <p class="lede">Held until <strong>${f.stamp(order.expires_at)}</strong>.</p>
  ${order.rejected ? `<p class="notice" role="status">The host couldn’t find your payment. Check the amount and reference, then send a new screenshot. ${help}</p>` : ''}
  ${config.payQr ? `<img class="pay-qr" src="${PAY_QR}" alt="Payment QR code" width="220">` : ''}
  <p>Tap or click any detail to copy it.</p>
  <dl class="rows">
    ${copyRow('Amount', total, (order.total_cents / 100).toFixed(order.total_cents % 100 ? 2 : 0))}
    ${copyRow('Reference', order.ref)}
    ${copyRow('Account number', config.payment.accountNumber)}
    ${copyRow('Account name', config.payment.accountName)}
    ${copyRow('Bank', config.payment.bank)}
  </dl>
  <small>Put the reference in the transfer note.</small>
  <form id="paid" class="form" novalidate>
    <label class="field">Name on your bank account <input name="payer" maxlength="80" autocomplete="name" value="${esc(order.name)}" required></label>
    <div class="field"><span id="proof-label">Screenshot of your transfer</span>
      <label class="attach"><img alt="Your screenshot" hidden><span>Attach screenshot</span>
        <input type="file" name="proof" accept="image/*" aria-labelledby="proof-label" required></label></div>
    <p class="error" id="error" role="alert" hidden></p>
    <button class="go" type="submit">I’ve paid</button>
  </form>
  <button type="button" class="link" id="cancel">Cancel order</button>`;

const submitted = ({ order, qty, total, help }) => `
  <h1>Checking your payment</h1>
  <p class="lede">The host is looking for ${total} from ${esc(order.payer)}. Your ${qty === 1 ? 'ticket is' : 'tickets are'} safe.</p>
  <p>This page updates by itself. Save the link and come back any time.</p>
  <small>Taking too long? ${help}</small>`;

// Only the order someone signed up on ever shows their member code.
const membership = ({ config, f, order, member }) => {
  if (!order.wants_member || !member) return '';
  if (member.joined_order !== order.id) {
    return '<section class="welcome"><h2>You’re already a member</h2><p>That phone or email has a membership. Use your member link to get the member price.</p></section>';
  }
  const each = config.member.ticketsEach;
  return `<section class="welcome" data-member="${member.code}"><h2>You’re a member</h2>
    <p>From the next party on, your link gets you ${each === 1 ? 'one ticket' : `${each} tickets`} at ${config.member.price ? f.money(config.member.price * 100) : 'a lower price'}. Keep it to yourself.</p>
    <div><code>${member.code}</code><button type="button" class="soft" id="member-link">Copy member link</button></div></section>`;
};

const ticket = async (t, i, { config, f, order, qty }) => {
  const qr = await QRCode.toString(t.code, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1d0a0e', light: '#0000' } });
  return `<li class="ticket"${t.look === NO_LOOK ? '' : ` data-look="${t.look}"`}>
    <div class="ticket-main">
      <p class="ticket-event">${esc(config.name)} ${esc(config.edition)}</p>
      <p class="ticket-name"><strong>${esc(order.name)}</strong>${qty > 1 ? `Ticket ${i + 1} of ${qty}` : 'Admits one'}${TIERS[t.tier]}${t.checked_in_at ? '<br>Checked in' : ''}</p>
      <p>${f.day(config.startsAt)}, ${f.time(config.startsAt)}</p>
    </div>
    <div class="ticket-code"><div class="qr" role="img" aria-label="QR code for ticket ${t.code}">${qr}</div><p class="code">${t.code}</p></div></li>`;
};

const confirmed = async (ctx) => {
  const { config, tickets, qty } = ctx;
  const cards = await Promise.all(tickets.map((t, i) => ticket(t, i, ctx)));
  return `
  <h1>You’re confirmed</h1>
  <p class="lede">${qty === 1 ? 'Show this code at the door.' : 'One code per person at the door.'} Each works once.</p>
  <dl class="rows"><div><dt>Address</dt><dd>${esc(config.address)}<small>${esc(config.arrivalNote)}</small></dd></div></dl>
  <ul class="tickets">${cards.join('')}</ul>
  ${membership(ctx)}
  ${tickets.some((t) => t.look !== NO_LOOK) ? '<a class="link" href="/dancefloor">See them on the dancefloor</a>' : ''}`;
};

const closed = ({ order, qty, help }) => {
  const expired = order.status === 'expired';
  return `
  <h1>${expired ? 'This order expired' : 'This order was cancelled'}</h1>
  <p class="lede">${expired ? `We didn’t hear about a payment in time, so the ${qty === 1 ? 'ticket' : 'tickets'} went back on sale.` : 'Its tickets are no longer valid.'}</p>
  <p>Already sent the money? Don’t pay again. ${help} Mention ${esc(order.ref)}.</p>
  <a class="go" href="/">Back to the event</a>`;
};

// Orders from an earlier party keep their page, without the new party's address or bank details.
const past = ({ config, order }) => `
  <h1>This order was for ${esc(config.name)} ${esc(order.event)}</h1>
  <p class="lede">That party is over. Thanks for being part of it.</p>
  <a class="go" href="/">See ${esc(config.name)} ${esc(config.edition)}</a>`;

const SCREENS = { pending, submitted, confirmed, expired: closed, cancelled: closed, past };

const summary = ({ config, f, order, split, total, looks }) => `
<aside class="summary" aria-labelledby="summary-h">
  <h2 id="summary-h">Order ${esc(order.ref)}</h2>
  ${order.status === 'confirmed' || !looks.length ? '' : `<div class="faces">${looks.map((l) => `<img alt="" data-look="${l}" hidden>`).join('')}</div>`}
  <dl>
    <div><dt>Event</dt><dd>${esc(config.name)} ${esc(config.edition)}</dd></div>
    <div><dt>When</dt><dd>${f.day(config.startsAt)}, ${f.time(config.startsAt)}</dd></div>
    <div><dt>Name</dt><dd>${esc(order.name)}</dd></div>
    <div><dt>Tickets</dt><dd>${split}</dd></div>
    ${order.wants_member && order.status !== 'confirmed' ? '<div><dt>Membership</dt><dd>Starts once you’re confirmed</dd></div>' : ''}
    <div class="sum"><dt>Total</dt><dd>${total}</dd></div>
  </dl>
</aside>`;

export async function orderView({ config, format: f }, order, tickets, member) {
  const screen = order.event === config.edition ? order.status : 'past';
  const ctx = {
    config, f, order, tickets, member,
    qty: order.member + order.early + order.regular,
    total: f.money(order.total_cents),
    split: describe(order),
    looks: order.looks.split(' ').filter((l) => l !== NO_LOOK),
    help: `Contact the host: ${esc(config.hostContact)}.`,
  };
  return page(config, {
    title: `Your order, ${config.name} ${config.edition}`,
    cls: 'order-page', styles: ['form', 'order'], script: 'order', party: true,
    body: `${topBar(config)}
<main class="order"><div class="order-main">${await SCREENS[screen](ctx)}</div>${screen === 'past' ? '' : summary(ctx)}</main>
${data('page-data', { status: screen })}`,
  });
}
