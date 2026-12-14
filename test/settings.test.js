import test from 'node:test';
import assert from 'node:assert/strict';
import { pricesOf, quote, describe } from '../public/shared/quote.js';
import { createFormat } from '../lib/format.js';
import { createStore } from '../lib/store/index.js';

const single = { edition: 'v2', capacity: 5, maxPerOrder: 5, holdHours: 12, member: { price: null, ticketsEach: 1 }, earlyBird: null, regular: { price: 250000 }, salesCloseAt: '2999-01-01T00:00:00Z' };

test('one price for everyone works without early bird or member prices', () => {
  const q = quote(2, { earlyLeft: 0, memberLeft: 1 }, pricesOf(single));
  assert.deepEqual([q.member, q.early, q.regular, q.totalCents, describe(q)], [0, 0, 2, 50_000_000, '2 tickets']);
  const { stock, orders } = createStore(':memory:', single);
  assert.equal(stock.availability().earlyLeft, 0);
  const o = orders.byToken(orders.create({ name: 'Ana', contact: 'a@x.com', looks: ['-'], expectedCents: 25_000_000 }));
  assert.equal(o.total_cents, 25_000_000);
});

test('dates and money follow the locale', () => {
  const at = '2027-01-01T22:00:00+07:00';
  const id = createFormat({ locale: 'en-GB', currency: 'IDR', timeZone: 'Asia/Jakarta' });
  assert.deepEqual([id.money(25_000_000).replace(/\s/, ' '), id.day(at), id.time(at)], ['Rp 250,000', 'Friday 1 January', '22:00']);
  const us = createFormat({ locale: 'en-US', currency: 'USD', timeZone: 'Asia/Jakarta' });
  assert.deepEqual([us.money(1550), us.time(at).replace(/\s/, ' ')], ['$15.50', '10 PM']);
});
