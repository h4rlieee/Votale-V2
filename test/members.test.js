import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createStore } from '../lib/store/index.js';
import { contactKey } from '../lib/store/contact.js';
import { quote } from '../public/shared/quote.js';

const config = {
  edition: 'v2', capacity: 10, holdHours: 12, salesCloseAt: '2027-01-30T18:00:00Z',
  member: { price: 12, ticketsEach: 1 }, earlyBird: { quantity: 2, price: 15 }, regular: { price: 22 },
};
const now = () => Date.parse('2027-01-01T00:00:00Z');

function setup(path = ':memory:', cfg = config) {
  const store = createStore(path, cfg, now);
  const { orders, stock, members } = store;
  const buy = (contact, { qty = 1, code, confirm = true } = {}) => {
    const member = code && members.byCode(code);
    const a = { ...stock.availability(), memberLeft: member ? members.allowance(member.id) : 0 };
    const o = orders.byToken(orders.create({ name: 'Ana', contact, looks: Array(qty).fill('-'), memberCode: code, expectedCents: stock.quote(qty, a).totalCents }));
    if (confirm) orders.confirm(o.id);
    return orders.byToken(o.token);
  };
  return { ...store, buy };
}

test('the same phone or email matches however it is typed', () => {
  assert.equal(contactKey('+62 812-3456-7890'), contactKey('0812 3456 7890'));
  assert.equal(contactKey(' Ana@Mail.com '), contactKey('ana@mail.com'));
  assert.notEqual(contactKey('ana1234567@mail.com'), contactKey('bob1234567@mail.com'));
  assert.equal(contactKey('@ana'), contactKey('Ana'));
});

test('member tickets go first, and only when they are the cheapest', () => {
  const prices = { member: 1200, early: 1500, regular: 2200 };
  assert.deepEqual(quote(3, { earlyLeft: 1, memberLeft: 1 }, prices), { member: 1, early: 1, regular: 1, totalCents: 4900 });
  assert.equal(quote(1, { earlyLeft: 1, memberLeft: 1 }, { ...prices, member: 1800 }).member, 0);
  assert.equal(quote(1, { earlyLeft: 0, memberLeft: 1 }, { ...prices, member: 1800 }).member, 1);
});

test('people who paid twice are suggested until they become members, and bring their history', () => {
  const { members, buy } = setup();
  buy('a@x.com');
  buy('b@x.com'); buy('b@x.com', { confirm: false });
  assert.equal(members.repeats().length, 0);
  buy('A@x.com ');
  assert.deepEqual(members.repeats().map((r) => [r.orders, r.tickets, r.cents]), [[2, 2, 3700]]);
  members.add({ name: 'Ana', contact: 'a@x.com' });
  assert.equal(members.repeats().length, 0);
  assert.equal(members.list()[0].orders.length, 2);
  assert.throws(() => members.add({ name: 'Ana', contact: 'A@X.com' }), { kind: 'exists' });
});

test('the member price needs the code, and runs out', () => {
  const { members, orders, buy } = setup();
  const m = members.add({ name: 'Ana', contact: 'a@x.com' });
  const plain = buy('a@x.com');
  assert.deepEqual([plain.member, plain.member_id], [0, m.id]);
  const first = buy('other@x.com', { qty: 2, code: m.code.toLowerCase() });
  assert.deepEqual([first.member, first.total_cents, first.member_id], [1, 2700, m.id]);
  assert.deepEqual(orders.ticketsFor(first.id).map((t) => t.tier), ['member', 'early']);
  assert.equal(buy('a@x.com', { code: m.code }).member, 0);
  orders.hostCancel(first.id);
  assert.equal(members.allowance(m.id), 1);
  assert.throws(() => buy('a@x.com', { code: 'NOPE' }), { kind: 'member' });
});

test('removing a member keeps their orders', () => {
  const { members, orders, buy } = setup();
  const m = members.add({ name: 'Ana', contact: 'a@x.com' });
  const o = buy('a@x.com');
  members.remove(m.id);
  assert.equal(orders.byToken(o.token).member_id, null);
});

test('a new edition starts fresh but remembers people', () => {
  const dir = mkdtempSync(join(tmpdir(), 'votale-'));
  const path = join(dir, 'v.db');
  const v2 = setup(path);
  const m = v2.members.add({ name: 'Ana', contact: 'a@x.com' });
  const old = v2.buy('a@x.com', { code: m.code });
  const [ticket] = v2.orders.ticketsFor(old.id);
  const v3 = setup(path, { ...config, edition: 'v3' });
  assert.equal(v3.stock.availability().left, 10);
  assert.equal(v3.members.allowance(m.id), 1);
  assert.equal(v3.door.checkIn(ticket.code).result, 'unknown');
  v3.buy('a@x.com');
  assert.deepEqual(v3.report().orders.map((o) => o.before), [1]);
  assert.equal(v3.members.list()[0].orders.length, 2);
  rmSync(dir, { recursive: true });
});

test('a database from before memberships is upgraded in place', () => {
  const dir = mkdtempSync(join(tmpdir(), 'votale-'));
  const path = join(dir, 'v.db');
  const old = new DatabaseSync(path);
  old.exec(`CREATE TABLE orders (id INTEGER PRIMARY KEY, token TEXT NOT NULL UNIQUE, ref TEXT NOT NULL UNIQUE, name TEXT NOT NULL, contact TEXT NOT NULL,
    looks TEXT NOT NULL, early INTEGER NOT NULL, regular INTEGER NOT NULL, total_cents INTEGER NOT NULL, status TEXT NOT NULL, payer TEXT, payment_ref TEXT,
    rejected INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, expires_at INTEGER, submitted_at INTEGER, closed_at INTEGER);
    INSERT INTO orders (token, ref, name, contact, looks, early, regular, total_cents, status, created_at) VALUES ('t','r','Ana','A@x.com','0-0-0-0-0',1,0,1500,'confirmed',1)`);
  old.close();
  const { stock, orders, members } = setup(path);
  assert.equal(stock.availability().left, 9);
  const m = members.add({ name: 'Ana', contact: 'a@x.com' });
  assert.equal(orders.byToken('t').member_id, m.id);
  rmSync(dir, { recursive: true });
});

test('signing up at checkout starts once paid, and the price starts at the next edition', () => {
  const dir = mkdtempSync(join(tmpdir(), 'votale-'));
  const path = join(dir, 'v.db');
  const { orders, members, stock } = setup(path);
  const make = (contact) => orders.byToken(orders.create({ name: 'Ana', contact, looks: ['-'], join: true, expectedCents: stock.quote(1).totalCents }));
  const o = make('a@x.com');
  assert.equal(members.byContact('a@x.com'), undefined);
  orders.confirm(o.id);
  const m = members.byContact('a@x.com');
  assert.deepEqual([m.joined_order, orders.byToken(o.token).member_id, members.allowance(m.id)], [o.id, m.id, 0]);
  // Someone else typing the same contact joins nothing new and doesn't take over the membership.
  const copy = make('A@x.com');
  orders.confirm(copy.id);
  assert.equal(members.list().length, 1);
  assert.equal(members.byContact('a@x.com').joined_order, o.id);
  assert.equal(setup(path, { ...config, edition: 'v3' }).members.allowance(m.id), 1);
  rmSync(dir, { recursive: true });
});

test('members can order with just their code', () => {
  const { members, orders, stock } = setup();
  const m = members.add({ name: 'Ana Lee', contact: 'a@x.com' });
  const price = stock.quote(1, { ...stock.availability(), memberLeft: 1 }).totalCents;
  const o = orders.byToken(orders.create({ name: '', contact: '', looks: ['-'], memberCode: m.code, expectedCents: price }));
  assert.deepEqual([o.name, o.contact, o.total_cents], ['Ana Lee', 'a@x.com', 1200]);
});
