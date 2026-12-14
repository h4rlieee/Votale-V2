import QRCode from 'qrcode';
import { house } from './house.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function formats(config) {
  const date = (opts) => new Intl.DateTimeFormat(config.locale, { timeZone: config.timeZone, ...opts });
  const money = new Intl.NumberFormat(config.locale, { style: 'currency', currency: config.currency, trailingZeroDisplay: 'stripIfInteger' });
  const clock = { hour: 'numeric', minute: '2-digit' };
  return {
    money: (cents) => money.format(cents / 100),
    day: (t) => date({ weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(t)),
    time: (t) => date(clock).format(new Date(t)),
    stamp: (t) => date({ weekday: 'short', day: 'numeric', month: 'short', ...clock }).format(new Date(t)),
  };
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function page(config, { title, body, script, cls = '', description = '' }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#4a0610">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">` : '<meta name="robots" content="noindex">'}
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/anybody.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/styles.css">
</head>
<body class="${cls}">
${config.draft ? '<p class="draft">Draft site. The date, place, prices and bank details are placeholders, so don’t send money.</p>' : ''}
${body}
${script ? `<script type="module" src="/assets/${script}"></script>` : ''}
</body>
</html>`;
}

const wordmark = (config) => `${esc(config.name.toLowerCase())}<span> ${esc(config.edition)}</span>`;

export function homeView(config, a, lit) {
  const f = formats(config);
  const early = f.money(config.earlyBird.price * 100);
  const regular = f.money(config.regular.price * 100);
  const on = a.left > 0 && !a.closed;
  const lights = lit.length
    ? `${lit.length} of ${config.capacity} windows lit so far.`
    : 'None lit yet. Be the first.';
  const max = Math.min(config.maxPerOrder, a.left);

  const form = on ? `
    <form id="order" class="order" novalidate
      data-left="${a.left}" data-early-left="${a.earlyLeft}" data-max="${config.maxPerOrder}"
      data-early="${Math.round(config.earlyBird.price * 100)}" data-regular="${Math.round(config.regular.price * 100)}"
      data-currency="${esc(config.currency)}" data-locale="${esc(config.locale)}">
      <div class="field qty">
        <span id="qty-label">How many?</span>
        <div class="stepper" role="group" aria-labelledby="qty-label">
          <button type="button" data-step="-1" aria-label="One fewer ticket" disabled>−</button>
          <output id="qty" aria-live="polite">1</output>
          <button type="button" data-step="1" aria-label="One more ticket" ${max < 2 ? 'disabled' : ''}>+</button>
        </div>
      </div>
      <label class="field">Your name
        <input name="name" autocomplete="name" maxlength="80" required>
      </label>
      <label class="field">Phone or email
        <input name="contact" maxlength="120" autocapitalize="off" spellcheck="false" required aria-describedby="contact-help">
        <small id="contact-help">So the host can reach you about your order.</small>
      </label>
      <p class="total"><span id="split"></span><strong id="total"></strong></p>
      <p class="error" id="error" role="alert" hidden></p>
      <button class="primary" type="submit">Get <span id="cta">1 ticket</span></button>
      <p class="fine">You pay by bank transfer on the next page. Your tickets are held for ${config.holdHours} hours.</p>
    </form>` : `
    <p class="ended">${a.closed ? 'Ticket sales have closed.' : 'Sold out. Unpaid tickets sometimes come back, so check again later.'}</p>`;

  return page(config, {
    title: `${config.name} ${config.edition}, a houseparty`,
    description: `${f.day(config.startsAt)}, ${f.time(config.startsAt)}, ${config.area}. Tickets from ${a.earlyLeft ? early : regular}.`,
    cls: 'split',
    script: 'home.js',
    body: `
<div class="scene-side">${house(config, lit)}</div>
<main>
  <a id="my-order" class="my-order" hidden>Go to your order</a>
  <h1 class="wordmark">${wordmark(config)}</h1>
  <p class="lede">A houseparty for ${config.capacity}. Every ticket lights a window. ${lights}</p>
  <dl class="facts">
    <div><dt>When</dt><dd>${f.day(config.startsAt)}<br>${f.time(config.startsAt)} to ${f.time(config.endsAt)}</dd></div>
    <div><dt>Where</dt><dd>${esc(config.area)}<br>Exact address comes with your ticket</dd></div>
    ${config.minimumAge ? `<div><dt>Age</dt><dd>${config.minimumAge} and over</dd></div>` : ''}
  </dl>

  <section aria-labelledby="tickets-h">
    <h2 id="tickets-h">Tickets</h2>
    <ul class="tiers">
      <li class="${a.earlyLeft && on ? '' : 'gone'}"><span>Early bird</span><span class="stock">${a.earlyLeft && on ? `${a.earlyLeft} left` : 'Gone'}</span><strong>${early}</strong></li>
      <li class="${on ? '' : 'gone'}"><span>Regular</span><span class="stock">${!on ? 'Gone' : a.earlyLeft ? 'Once early bird is gone' : `${a.left} left`}</span><strong>${regular}</strong></li>
    </ul>
    ${form}
  </section>

  <section aria-labelledby="how-h">
    <h2 id="how-h">How it works</h2>
    <ol class="how">
      <li><strong>Order.</strong> You get a private order page with the bank details and a reference code.</li>
      <li><strong>Transfer.</strong> Send the exact amount with your reference, then tell us you’ve paid.</li>
      <li><strong>Get in.</strong> Once the host confirms, your order page shows the address and one QR code per ticket.</li>
    </ol>
    <p>We don’t send emails, so keep the link to your order page. Questions? Contact the host: ${esc(config.hostContact)}.</p>
  </section>
</main>`,
  });
}

const copyRow = (label, value, copy = value) => `
  <div><dt>${label}</dt><dd><span>${esc(value)}</span>
  <button type="button" class="copy" data-copy="${esc(copy)}" aria-label="Copy ${label.toLowerCase()}">Copy</button></dd></div>`;

export async function orderView(config, order, tickets, lit) {
  const f = formats(config);
  const qty = order.early + order.regular;
  const total = f.money(order.total_cents);
  const split = [order.early && `${order.early} early bird`, order.regular && `${order.regular} regular`].filter(Boolean).join(' + ');
  const help = `Contact the host: ${esc(config.hostContact)}.`;
  let body;

  if (order.status === 'pending') {
    body = `
  <h1>Pay ${total} to lock it in</h1>
  <p class="lede">${plural(qty, 'ticket')} held for ${esc(order.name)} until <strong>${f.stamp(order.expires_at)}</strong>.</p>
  ${order.rejected ? `<p class="notice" role="status">The host couldn’t find your payment. Check the amount and reference, then send the details again. ${help}</p>` : ''}
  <section aria-labelledby="pay-h">
    <h2 id="pay-h">1. Make the transfer</h2>
    ${config.payment.qrImage ? `<img class="pay-qr" src="/assets/${esc(config.payment.qrImage)}" alt="Payment QR code" width="220">` : ''}
    <dl class="pay">
      ${copyRow('Amount', total, (order.total_cents / 100).toFixed(2))}
      ${copyRow('Reference', order.ref)}
      ${copyRow('Account number', config.payment.accountNumber)}
      ${copyRow('Account name', config.payment.accountName)}
      <div><dt>Bank</dt><dd>${esc(config.payment.bank)}</dd></div>
    </dl>
    <p class="fine">Put the reference in the transfer note so the host can match it to you.</p>
  </section>
  <section aria-labelledby="paid-h">
    <h2 id="paid-h">2. Tell us you’ve paid</h2>
    <form id="paid" class="order" novalidate>
      <label class="field">Name on the account you paid from
        <input name="payer" maxlength="80" autocomplete="name" required>
      </label>
      <label class="field"><span>Bank transaction number <i>(optional)</i></span>
        <input name="paymentRef" maxlength="80" autocapitalize="off" spellcheck="false">
      </label>
      <p class="error" id="error" role="alert" hidden></p>
      <button class="primary" type="submit">I’ve paid ${total}</button>
    </form>
  </section>
  <button type="button" class="quiet" id="cancel">Cancel this order</button>`;
  } else if (order.status === 'submitted') {
    body = `
  <h1>Checking your payment</h1>
  <p class="lede">The host is looking for ${total} from ${esc(order.payer)}. Your ${qty === 1 ? 'ticket is' : 'tickets are'} safe in the meantime and won’t expire.</p>
  <p>This page updates by itself. You can close it and come back to the same link later.</p>
  <dl class="facts"><div><dt>Order</dt><dd>${esc(order.ref)}<br>${split}</dd></div></dl>
  <p class="fine">Taking too long? ${help}</p>`;
  } else if (order.status === 'confirmed') {
    const cards = await Promise.all(tickets.map(async (t, i) => {
      const qr = await QRCode.toString(t.code, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#2b0308', light: '#0000' } });
      return `<li class="ticket">
        <div class="qr" role="img" aria-label="QR code for ticket ${t.code}">${qr}</div>
        <div class="stub"><p class="ticket-name">${esc(order.name)}</p>
        <p>${qty > 1 ? `Ticket ${i + 1} of ${qty}` : 'Admits one'}<br>${t.tier === 'early' ? 'Early bird' : 'Regular'}, window ${t.window_no}</p>
        <p class="code">${t.code}</p>${t.checked_in_at ? '<p class="used">Checked in</p>' : ''}</div></li>`;
    }));
    body = `
  <h1>You’re in</h1>
  <p class="lede">${qty === 1 ? 'Your window is' : `Your ${qty} windows are`} lit. See you ${f.day(config.startsAt)} at ${f.time(config.startsAt)}.</p>
  <dl class="facts"><div><dt>Where</dt><dd>${esc(config.address)}<br>${esc(config.arrivalNote)}</dd></div>
  <div><dt>Order</dt><dd>${esc(order.ref)}<br>${split}</dd></div></dl>
  <section aria-labelledby="t-h">
    <h2 id="t-h">${qty === 1 ? 'Your ticket' : 'Your tickets'}</h2>
    <p>${qty === 1 ? 'Show this code at the door.' : 'Each person needs their own code at the door.'} Each one works once, so only share it with the person using it.</p>
    <ul class="tickets">${cards.join('')}</ul>
  </section>`;
  } else {
    const expired = order.status === 'expired';
    body = `
  <h1>${expired ? 'This order expired' : 'This order was cancelled'}</h1>
  <p class="lede">${expired ? `We didn’t hear about a payment in time, so the ${qty === 1 ? 'ticket' : 'tickets'} went back on sale.` : 'Its tickets are no longer valid.'}</p>
  <p>Already sent the money? Don’t pay again. ${help} Mention ${esc(order.ref)}.</p>
  <a class="primary" href="/">See what’s left</a>`;
  }

  return page(config, {
    title: `Your order, ${config.name} ${config.edition}`,
    cls: 'split order-page',
    script: 'order.js',
    body: `
<div class="scene-side">${house(config, lit, tickets.map((t) => t.window_no))}</div>
<main data-status="${order.status}">
  <p class="wordmark small"><a href="/">${wordmark(config)}</a></p>
  ${body}
</main>`,
  });
}

export const messageView = (config, title, text) => page(config, {
  title, cls: 'plain',
  body: `<main><p class="wordmark small"><a href="/">${wordmark(config)}</a></p><h1>${esc(title)}</h1><p class="lede">${esc(text)}</p><a class="primary" href="/">Go to the party page</a></main>`,
});

export const loginView = (config) => page(config, {
  title: `Host, ${config.name}`, cls: 'plain', script: 'login.js',
  body: `<main><p class="wordmark small"><a href="/">${wordmark(config)}</a></p>
  <h1>Host sign in</h1>
  <form id="login" class="order" novalidate>
    <label class="field">Passcode <input type="password" name="passcode" autocomplete="current-password" required></label>
    <p class="error" id="error" role="alert" hidden></p>
    <button class="primary" type="submit">Sign in</button>
  </form></main>`,
});

const hostNav = (config, current) => `
<header class="host-bar">
  <p class="wordmark small"><a href="/">${wordmark(config)}</a></p>
  <nav aria-label="Host">
    <a href="/host" ${current === 'orders' ? 'aria-current="page"' : ''}>Orders</a>
    <a href="/host/door" ${current === 'door' ? 'aria-current="page"' : ''}>Door</a>
    <button type="button" class="quiet" id="logout">Sign out</button>
  </nav>
</header>`;

export const hostView = (config) => page(config, {
  title: `Orders, ${config.name}`, cls: 'host', script: 'host.js',
  body: `${hostNav(config, 'orders')}
<main>
  <dl class="stats" id="stats" aria-live="polite"></dl>
  <div class="host-tools">
    <label class="field">Find an order <input id="search" type="search" placeholder="Name, contact or reference" autocomplete="off"></label>
    <a class="secondary" href="/api/host/guests.csv" download>Download guest list</a>
  </div>
  <p class="error" id="error" role="alert" hidden></p>
  <div id="lists"><p>Loading orders…</p></div>
</main>
<dialog id="ask"><form method="dialog"><h2></h2><p></p><div class="actions"><button class="secondary" value="no">Keep it</button><button class="primary" value="yes"></button></div></form></dialog>`,
});

export const doorView = (config) => page(config, {
  title: `Door, ${config.name}`, cls: 'host door', script: 'door.js',
  body: `${hostNav(config, 'door')}
<main>
  <script src="/vendor/jsqr.js"></script>
  <p class="count" id="count" aria-live="polite"></p>
  <div class="viewer"><video id="video" playsinline muted hidden></video>
    <div id="idle"><button type="button" class="primary" id="start">Start camera</button>
    <label class="secondary">Scan from a photo<input type="file" id="photo" accept="image/*" capture="environment"></label></div></div>
  <div id="result" class="result" role="status" hidden><h2></h2><p></p><button type="button" id="undo" class="secondary" hidden>Undo check-in</button></div>
  <form id="manual" class="manual" novalidate>
    <label class="field">Or type the ticket code <input name="code" maxlength="14" autocapitalize="characters" autocomplete="off" spellcheck="false"></label>
    <button class="secondary" type="submit">Check in</button>
  </form>
  <p class="error" id="error" role="alert" hidden></p>
</main>`,
});
