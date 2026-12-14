import { page, esc, data } from './layout.js';
import { pricesOf } from '../../public/shared/quote.js';

const ticketForm = (config, f) => {
  const { price, ticketsEach } = config.member;
  return `
<section class="checkout" id="tickets" aria-label="Tickets">
  <div class="studio">
    <div class="stage"><canvas id="studio" role="img" aria-label="Your guests"></canvas>
      <button type="button" class="soft" id="shuffle">Shuffle</button></div>
    <div id="maker"></div>
  </div>
  <form id="order" class="form" novalidate>
    <div class="quantity"><h2 id="qty-label">Tickets</h2>
      <div class="stepper" role="group" aria-labelledby="qty-label">
        <button type="button" id="less" aria-label="One ticket fewer">−</button>
        <output id="qty" aria-live="polite">1</output>
        <button type="button" id="more" aria-label="One ticket more">+</button>
      </div></div>
    <div id="details">
      <label class="field">Name <input name="name" autocomplete="name" maxlength="80" required></label>
      <label class="field">Phone or email <input name="contact" maxlength="120" autocomplete="email" autocapitalize="off" spellcheck="false" required></label>
      <label class="tick"><input type="checkbox" name="join"><span><strong>Become a member</strong>Free. ${ticketsEach === 1 ? 'One ticket' : `${ticketsEach} tickets`} per party at ${price ? f.money(price * 100) : 'a lower price'}, starting with the next one.</span></label>
    </div>
    <p id="member-on" class="member-on" role="status" hidden><span></span><button type="button" class="link" id="member-clear">Not you?</button></p>
    <p class="total"><span id="split"></span><strong id="total"></strong></p>
    <p class="error" id="error" role="alert" hidden></p>
    <button class="go" type="submit" id="buy">Order</button>
    <small>Next: pay by bank transfer.</small>
    <div id="member">
      <button type="button" class="link" id="member-open" aria-expanded="false" aria-controls="member-form">I have a member code</button>
      <div id="member-form" class="inline" hidden>
        <label class="field">Member code <input id="member-code" maxlength="20" autocapitalize="characters" autocomplete="off" spellcheck="false"></label>
        <button type="button" class="soft" id="member-apply">Apply</button>
      </div>
    </div>
  </form>
</section>`;
};

const prices = (config, f, a) => {
  const p = pricesOf(config);
  const row = (name, note, cents, gone = false) =>
    `<tr${gone ? ' class="gone"' : ''}><th scope="row">${name}</th><td>${note}</td><td>${f.money(cents)}</td></tr>`;
  return `<table class="prices"><caption>Prices</caption><tbody>
    ${config.earlyBird ? row('Early bird', a.earlyLeft ? `${a.earlyLeft} left` : 'Sold out', p.early, !a.earlyLeft) : ''}
    ${row(config.earlyBird ? 'Regular' : 'Ticket', a.earlyLeft ? 'After early bird' : `${a.left} left`, p.regular, !a.left)}
    ${config.member.price ? row('Member', `${config.member.ticketsEach} per party`, p.member, !a.left) : ''}
  </tbody></table>`;
};

export function homeView({ config, format: f }, a) {
  const open = a.left > 0 && !a.closed;
  const from = f.money(pricesOf(config)[a.earlyLeft ? 'early' : 'regular']);
  const status = a.closed ? 'Sales have closed' : a.left ? (a.earlyLeft ? `From ${from}` : from) : 'Sold out';
  const hours = `${f.time(config.startsAt)} ${config.endsAt ? `to ${f.time(config.endsAt)}` : 'till late'}`;

  return page(config, {
    title: `${config.name} ${config.edition}, a houseparty`,
    description: `${f.day(config.startsAt)}, ${f.time(config.startsAt)}, ${config.area}. Tickets on sale now.`,
    cls: 'home', styles: ['home', 'form'], script: 'home', party: true,
    body: `
<header class="hero" id="hero">
  <canvas id="sign" aria-hidden="true"></canvas>
  <nav class="hero-nav" id="hero-nav" aria-label="Site"><p>A houseparty</p>
    <div><a class="on-red" id="my-order" hidden>Your order</a><button type="button" class="on-red" id="light" aria-pressed="true" hidden>Light on</button></div></nav>
  <h1>${esc(config.name)} <span>${esc(config.edition)}</span></h1>
  <div class="hero-bar" id="hero-bar">
    <p><strong>${f.day(config.startsAt)}</strong>${hours}</p>
    <p><strong>${esc(config.area)}</strong>${config.minimumAge ? `Ages ${config.minimumAge} and up` : 'All ages'}</p>
    <p><strong>${status}</strong>${open ? `${a.left} tickets left` : 'See you next time'}</p>
    ${open ? '<a class="go" href="#tickets">Get tickets</a>' : ''}
  </div>
</header>
<main>
  ${open ? ticketForm(config, f) : `<section class="checkout closed"><h2>${status}</h2><p>For the next one, ask the host: ${esc(config.hostContact)}.</p></section>`}
  <div class="about">
    <section><h2>Details</h2>
      <dl class="rows">
        <div><dt>When</dt><dd>${f.day(config.startsAt)}<small>${hours}</small></dd></div>
        <div><dt>Where</dt><dd>${esc(config.area)}<small>Full address on your ticket</small></dd></div>
        ${config.minimumAge ? `<div><dt>Age</dt><dd>${config.minimumAge} and up</dd></div>` : ''}
        <div><dt>Questions</dt><dd>${esc(config.hostContact)}</dd></div>
      </dl></section>
    <section>${prices(config, f, a)}</section>
    <section><h2>How it works</h2>
      <ol class="steps">
        <li>Order. Save the link to your order page.</li>
        <li>Pay by bank transfer.</li>
        <li>Show your QR code at the door.</li>
      </ol></section>
  </div>
</main>
${data('page-data', { name: config.name, edition: config.edition, open, stock: { left: a.left, earlyLeft: a.earlyLeft }, max: config.maxPerOrder, prices: pricesOf(config), currency: config.currency, locale: config.locale })}`,
  });
}
