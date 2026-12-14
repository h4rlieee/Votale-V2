import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../lib/store/index.js';

const config = {
  capacity: 5, maxPerOrder: 5, holdHours: 12,
  edition: 'v2', member: { price: 12, ticketsEach: 1 },
  earlyBird: { quantity: 2, price: 15 }, regular: { price: 22 },
  salesCloseAt: '2027-01-30T18:00:00Z',
};
const LATER = 13 * 3_600_000;

function setup() {
  const clock = { t: Date.parse('2027-01-01T00:00:00Z') };
  const store = createStore(':memory:', config, () => clock.t);
  const { orders, stock } = store;
  const order = (qty, name = 'Guest') => {
    const looks = Array.from({ length: qty }, (_, i) => `${i}-0-0-0-0`);
    return orders.byToken(orders.create({ name, contact: 'x', looks, expectedCents: stock.quote(qty).totalCents }));
  };
  return { clock, ...store, order };
}

test('an order bigger than the early bird batch splits across both prices', () => {
  const o = setup().order(3);
  assert.deepEqual([o.early, o.regular, o.total_cents], [2, 1, 5200]);
});

test('cannot oversell, and held tickets count', () => {
  const { stock, order } = setup();
  order(4);
  assert.equal(stock.availability().left, 1);
  assert.throws(() => order(2), { kind: 'stock' });
});

test('refuses a total the guest did not see', () => {
  const { orders } = setup();
  assert.throws(() => orders.create({ name: 'a', contact: 'b', looks: ['0-0-0-0-0'], expectedCents: 1 }), { kind: 'price' });
});

test('unpaid orders expire and return early bird tickets; reported payments do not', () => {
  const { clock, orders, stock, order } = setup();
  const unpaid = order(2), paid = order(1);
  orders.reportPayment(paid.token, { payer: 'P', proof: Buffer.from('x') });
  clock.t += LATER;
  assert.equal(orders.byToken(unpaid.token).status, 'expired');
  assert.equal(orders.byToken(paid.token).status, 'submitted');
  assert.deepEqual([stock.availability().left, stock.availability().earlyLeft], [4, 2]);
});

test('a late payment can be confirmed only while there is room', () => {
  const { clock, orders, order } = setup();
  const late = order(3);
  clock.t += LATER;
  order(4);
  assert.throws(() => orders.confirm(late.id), { kind: 'stock' });
  assert.equal(orders.byToken(late.token).status, 'expired');
});

test('confirming issues one ticket per guest, once, keeping each look', () => {
  const { orders, order } = setup();
  const o = order(5);
  assert.deepEqual(orders.crowd(), []);
  orders.confirm(o.id);
  orders.confirm(o.id);
  assert.deepEqual(orders.ticketsFor(o.id).map((t) => [t.tier, t.look[0]]),
    [['early', '0'], ['early', '1'], ['regular', '2'], ['regular', '3'], ['regular', '4']]);
  assert.equal(orders.crowd().length, 5);
});

test('a ticket gets in once, and cancelling kills it', () => {
  const { orders, door, stock, order } = setup();
  const o = order(1, 'Ana');
  orders.confirm(o.id);
  const [{ code }] = orders.ticketsFor(o.id);
  assert.equal(door.checkIn(code.toLowerCase()).result, 'in');
  assert.equal(door.checkIn(code).result, 'used');
  door.undo(code);
  assert.equal(door.checkIn(code).result, 'in');
  orders.hostCancel(o.id);
  assert.equal(door.checkIn(code).result, 'unknown');
  assert.equal(stock.availability().left, 5);
});

test('sales close on time', () => {
  const { clock, order } = setup();
  clock.t = Date.parse('2027-01-30T18:00:01Z');
  assert.throws(() => order(1), { kind: 'closed' });
});
