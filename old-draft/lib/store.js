import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomInt } from 'node:crypto';

// No 0/O, 1/I/L: these get read aloud and typed at the door.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const code = (n) => Array.from({ length: n }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
const HOUR = 3_600_000;

export class StoreError extends Error {
  constructor(kind, message, extra = {}) {
    super(message);
    this.kind = kind;
    Object.assign(this, extra);
  }
}

// Order status:
//   pending   tickets held, waiting for the guest to pay
//   submitted guest says they've paid, host needs to check
//   confirmed host found the money, tickets are live
//   expired   hold ran out before the guest reported a payment
//   cancelled by guest or host
export function createStore(path, config, now = () => Date.now()) {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY,
      token TEXT NOT NULL UNIQUE,
      ref TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      contact TEXT NOT NULL,
      early INTEGER NOT NULL,
      regular INTEGER NOT NULL,
      total_cents INTEGER NOT NULL,
      status TEXT NOT NULL,
      payer TEXT,
      payment_ref TEXT,
      rejected INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      expires_at INTEGER,
      submitted_at INTEGER,
      closed_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id),
      code TEXT NOT NULL UNIQUE,
      window_no INTEGER NOT NULL UNIQUE,
      tier TEXT NOT NULL,
      checked_in_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL);
  `);

  const q = (sql) => db.prepare(sql);
  const tx = (fn) => {
    db.exec('BEGIN IMMEDIATE');
    try {
      const out = fn();
      db.exec('COMMIT');
      return out;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  };

  const sweep = () =>
    q(`UPDATE orders SET status = 'expired', closed_at = ?1 WHERE status = 'pending' AND expires_at <= ?1`).run(now());

  const cents = (price) => Math.round(price * 100);

  function availability() {
    sweep();
    const held = q(`SELECT COALESCE(SUM(early),0) early, COALESCE(SUM(regular),0) regular
                    FROM orders WHERE status IN ('pending','submitted','confirmed')`).get();
    const left = Math.max(0, config.capacity - held.early - held.regular);
    return {
      left,
      earlyLeft: Math.min(left, Math.max(0, config.earlyBird.quantity - held.early)),
      closed: now() >= Date.parse(config.salesCloseAt),
    };
  }

  // Early bird tickets go first; whatever is over spills into regular.
  function quote(qty, a = availability()) {
    const early = Math.min(qty, a.earlyLeft);
    const regular = qty - early;
    return { early, regular, totalCents: early * cents(config.earlyBird.price) + regular * cents(config.regular.price) };
  }

  const byToken = (token) => {
    sweep();
    return q('SELECT * FROM orders WHERE token = ?').get(token);
  };
  const byId = (id) => {
    sweep();
    const order = q('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) throw new StoreError('missing', 'That order no longer exists.');
    return order;
  };

  return {
    db,
    availability,
    quote,
    byToken,

    ticketsFor: (orderId) => q('SELECT * FROM tickets WHERE order_id = ? ORDER BY id').all(orderId),
    litWindows: () => q('SELECT window_no FROM tickets').all().map((t) => t.window_no),

    createOrder({ name, contact, qty, expectedCents }) {
      return tx(() => {
        const a = availability();
        if (a.closed) throw new StoreError('closed', 'Ticket sales have closed.');
        if (qty > a.left) {
          throw new StoreError('stock', a.left ? `Only ${a.left} left. Choose fewer tickets.` : 'Tickets just sold out.', { availability: a });
        }
        const price = quote(qty, a);
        // Never charge more than the guest saw when they pressed the button.
        if (price.totalCents !== expectedCents) {
          throw new StoreError('price', 'The price changed while you were here. Check the new total, then order again.', { availability: a });
        }
        const token = randomBytes(18).toString('base64url');
        q(`INSERT INTO orders (token, ref, name, contact, early, regular, total_cents, status, created_at, expires_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`)
          .run(token, `VOT-${code(5)}`, name, contact, price.early, price.regular, price.totalCents, now(), now() + config.holdHours * HOUR);
        return token;
      });
    },

    submitPayment(token, { payer, paymentRef }) {
      const order = byToken(token);
      if (!order) throw new StoreError('missing', 'We can’t find that order.');
      if (order.status !== 'pending') throw new StoreError('state', 'This order has changed. Reload the page to see where it stands.');
      q(`UPDATE orders SET status = 'submitted', payer = ?, payment_ref = ?, submitted_at = ? WHERE id = ?`)
        .run(payer, paymentRef || null, now(), order.id);
    },

    guestCancel(token) {
      const order = byToken(token);
      if (!order) throw new StoreError('missing', 'We can’t find that order.');
      if (order.status !== 'pending') throw new StoreError('state', 'This order can no longer be cancelled here. Message the host instead.');
      q(`UPDATE orders SET status = 'cancelled', closed_at = ? WHERE id = ?`).run(now(), order.id);
    },

    confirm(id) {
      return tx(() => {
        const order = byId(id);
        if (order.status === 'confirmed') return;
        const qty = order.early + order.regular;
        // Expired or cancelled orders gave their tickets back, so a late payment needs room.
        if (['expired', 'cancelled'].includes(order.status) && availability().left < qty) {
          throw new StoreError('stock', `Not enough tickets left to confirm this order (needs ${qty}).`);
        }
        q(`UPDATE orders SET status = 'confirmed', closed_at = ? WHERE id = ?`).run(now(), id);

        const taken = new Set(q('SELECT window_no FROM tickets').all().map((t) => t.window_no));
        const free = [];
        for (let n = 1; n <= config.capacity; n++) if (!taken.has(n)) free.push(n);
        const tiers = [...Array(order.early).fill('early'), ...Array(order.regular).fill('regular')];
        for (const tier of tiers) {
          const [windowNo] = free.splice(randomInt(free.length), 1);
          q('INSERT INTO tickets (order_id, code, window_no, tier) VALUES (?, ?, ?, ?)').run(id, code(10), windowNo, tier);
        }
      });
    },

    // Host couldn't find the transfer: give the guest a fresh hold to sort it out.
    reject(id) {
      const order = byId(id);
      if (order.status !== 'submitted') throw new StoreError('state', 'This order has already moved on.');
      q(`UPDATE orders SET status = 'pending', rejected = 1, expires_at = ? WHERE id = ?`).run(now() + config.holdHours * HOUR, id);
    },

    hostCancel(id) {
      return tx(() => {
        byId(id);
        q('DELETE FROM tickets WHERE order_id = ?').run(id);
        q(`UPDATE orders SET status = 'cancelled', closed_at = ? WHERE id = ?`).run(now(), id);
      });
    },

    checkIn(raw) {
      const clean = String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
      const ticket = q(`SELECT t.*, o.name, o.early + o.regular AS party FROM tickets t
                        JOIN orders o ON o.id = t.order_id WHERE t.code = ?`).get(clean);
      if (!ticket) return { result: 'unknown' };
      const { changes } = q('UPDATE tickets SET checked_in_at = ? WHERE id = ? AND checked_in_at IS NULL').run(now(), ticket.id);
      const inside = q('SELECT COUNT(*) n FROM tickets WHERE order_id = ? AND checked_in_at IS NOT NULL').get(ticket.order_id).n;
      return {
        result: changes ? 'in' : 'used',
        name: ticket.name, code: ticket.code, party: ticket.party, inside, at: ticket.checked_in_at,
      };
    },

    undoCheckIn: (c) => q('UPDATE tickets SET checked_in_at = NULL WHERE code = ?').run(c),

    summary() {
      const a = availability();
      const orders = q('SELECT * FROM orders ORDER BY COALESCE(submitted_at, created_at) DESC').all();
      const tickets = q('SELECT * FROM tickets ORDER BY id').all();
      for (const o of orders) o.tickets = tickets.filter((t) => t.order_id === o.id);
      return {
        ...a,
        confirmed: tickets.length,
        checkedIn: tickets.filter((t) => t.checked_in_at).length,
        takenCents: orders.filter((o) => o.status === 'confirmed').reduce((s, o) => s + o.total_cents, 0),
        orders,
      };
    },

    addSession(hash, ttl) {
      q('DELETE FROM sessions WHERE expires_at <= ?').run(now());
      q('INSERT INTO sessions VALUES (?, ?)').run(hash, now() + ttl);
    },
    hasSession: (hash) => Boolean(q('SELECT 1 FROM sessions WHERE hash = ? AND expires_at > ?').get(hash, now())),
    dropSession: (hash) => q('DELETE FROM sessions WHERE hash = ?').run(hash),
  };
}
