import test from 'node:test';
import assert from 'node:assert/strict';
import { withDetails } from '../lib/details.js';
import example from '../details.example.js';

const real = { address: '1 Real Road', arrivalNote: 'Blue door', hostContact: '@host', payment: { bank: 'A Bank', accountName: 'A Name', accountNumber: '123', qrImage: null } };

test('private details are added to the public settings', () => {
  const c = withDetails({ draft: false, name: 'Votale' }, real, example);
  assert.deepEqual([c.name, c.address, c.payment.accountNumber, c.draft], ['Votale', '1 Real Road', '123', false]);
});

test('the draft warning stays up while any made-up value is left', () => {
  const left = { ...real, payment: { ...real.payment, accountNumber: example.payment.accountNumber } };
  assert.equal(withDetails({ draft: false }, left, example).draft, true);
  assert.equal(withDetails({ draft: true }, real, example).draft, true);
});

test('a misspelled or empty value is refused', () => {
  const { accountNumber, ...payment } = real.payment;
  assert.throws(() => withDetails({}, { ...real, payment: { ...payment, acountNumber: '123' } }, example), /acountNumber.*accountNumber/);
  assert.throws(() => withDetails({}, { ...real, address: ' ' }, example), /address/);
});
