import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../lib/store.js';

const config = {
  capacity: 5, maxPerOrder: 5, holdHours: 12,
  earlyBird: { quantity: 2, price: 15 }, regular: { price: 22 },
  salesCloseAt: '2027-01-30T18:00:00Z',
};
function setup() {
  const clock = { t: Date.parse('2027-01-01T00:00:00Z') };
  const store = createStore(':memory:', config, () => clock.t);
  const order = (qty, name = 'Guest') => {
    const token = store.createOrder({ name, contact: 'x', qty, expectedCents: store.quote(qty).totalCents });
    return store.byToken(token);
  };
  return { clock, store, order };
}

test('an order bigger than the early bird batch splits across both prices', () => {
  const o = setup().order(3);
  assert.deepEqual([o.early, o.regular, o.total_cents], [2, 1, 15 * 200 + 2200]);
});

test('cannot oversell, and held tickets count', () => {
  const { store, order } = setup();
  order(4);
  assert.equal(store.availability().left, 1);
  assert.throws(() => order(2), { kind: 'stock' });
});

test('refuses to charge a total the guest did not see', () => {
  const { store } = setup();
  assert.throws(() => store.createOrder({ name: 'a', contact: 'b', qty: 1, expectedCents: 1 }), { kind: 'price' });
});

test('unpaid orders expire and return early bird tickets; reported payments do not', () => {
  const { clock, store, order } = setup();
  const unpaid = order(2);
  const paid = order(1);
  store.submitPayment(paid.token, { payer: 'P' });
  clock.t += 13 * 3_600_000;
  assert.equal(store.byToken(unpaid.token).status, 'expired');
  assert.equal(store.byToken(paid.token).status, 'submitted');
  assert.deepEqual([store.availability().left, store.availability().earlyLeft], [4, 2]);
});

test('a late payment can be confirmed only while there is room', () => {
  const { clock, store, order } = setup();
  const late = order(3);
  clock.t += 13 * 3_600_000;
  order(4);
  assert.throws(() => store.confirm(late.id), { kind: 'stock' });
  assert.equal(store.byToken(late.token).status, 'expired');
});

test('confirming issues one ticket per place, once, with distinct windows', () => {
  const { store, order } = setup();
  const o = order(5);
  store.confirm(o.id);
  store.confirm(o.id);
  const tickets = store.ticketsFor(o.id);
  assert.equal(tickets.length, 5);
  assert.deepEqual(tickets.map((t) => t.window_no).sort(), [1, 2, 3, 4, 5]);
});

test('a ticket gets in once, and cancelling kills it', () => {
  const { store, order } = setup();
  const o = order(1, 'Ana');
  store.confirm(o.id);
  const [{ code }] = store.ticketsFor(o.id);
  assert.equal(store.checkIn(code.toLowerCase()).result, 'in');
  assert.equal(store.checkIn(code).result, 'used');
  store.undoCheckIn(code);
  assert.equal(store.checkIn(code).result, 'in');
  store.hostCancel(o.id);
  assert.equal(store.checkIn(code).result, 'unknown');
  assert.equal(store.availability().left, 5);
});

test('sales close on time', () => {
  const { clock, order } = setup();
  clock.t = Date.parse('2027-01-30T18:00:01Z');
  assert.throws(() => order(1), { kind: 'closed' });
});
