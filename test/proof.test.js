import test from 'node:test';
import assert from 'node:assert/strict';
import { readProof } from '../lib/proof.js';
import { createStore } from '../lib/store/index.js';

const jpeg = (size = 200, fill = 1) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(size, fill)]);

test('only a JPEG of a sensible size is accepted', () => {
  assert.deepEqual(readProof(jpeg().toString('base64')), jpeg());
  assert.throws(() => readProof(undefined), { status: 400 });
  assert.throws(() => readProof(Buffer.from('<script>'.repeat(40)).toString('base64')), { status: 400 });
  assert.throws(() => readProof(jpeg(3_000_001).toString('base64')), { status: 413 });
});

test('a screenshot is kept with its order, and a new one replaces it', () => {
  const config = { edition: 'v2', capacity: 5, maxPerOrder: 5, holdHours: 12, member: { price: 12, ticketsEach: 1 }, earlyBird: { quantity: 2, price: 15 }, regular: { price: 22 }, salesCloseAt: '2999-01-01T00:00:00Z' };
  const { orders, report } = createStore(':memory:', config);
  const { id, token } = orders.byToken(orders.create({ name: 'Ana', contact: 'a@x.com', looks: ['-'], expectedCents: 1500 }));
  assert.equal(report().orders[0].has_proof, 0);
  orders.reportPayment(token, { payer: 'Ana', proof: jpeg(200, 1) });
  orders.reject(id);
  orders.reportPayment(token, { payer: 'Ana', proof: jpeg(200, 2) });
  assert.deepEqual(Buffer.from(orders.proof(id)), jpeg(200, 2));
  assert.equal(report().orders[0].has_proof, 1);
  assert.throws(() => orders.reportPayment(token, { payer: 'Ana', proof: jpeg() }), { kind: 'state' });
});
