import { DatabaseSync } from 'node:sqlite';
import { contactKey } from './contact.js';

// Columns added after the first version. Older databases get them on start.
const ADDED = {
  orders: [
    ['event', "TEXT NOT NULL DEFAULT ''"], // which edition this order was for
    ['contact_key', "TEXT NOT NULL DEFAULT ''"],
    ['member_id', 'INTEGER REFERENCES members(id) ON DELETE SET NULL'],
    ['member', 'INTEGER NOT NULL DEFAULT 0'], // tickets bought at the member price
    ['wants_member', 'INTEGER NOT NULL DEFAULT 0'], // ticked "Become a member"
  ],
  members: [
    ['joined_order', 'INTEGER'], // the order they signed up on, empty if the host added them
  ],
};
const columns = (table) => ADDED[table].map(([name, type]) => `${name} ${type}`).join(',\n    ');

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,         -- what the member types or opens to get their price
    name TEXT NOT NULL,
    contact TEXT NOT NULL,
    contact_key TEXT NOT NULL UNIQUE,  -- see contact.js
    notes TEXT NOT NULL DEFAULT '',    -- only the host sees these
    created_at INTEGER NOT NULL,
    ${columns('members')}
  );
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY,
    token TEXT NOT NULL UNIQUE,
    ref TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    contact TEXT NOT NULL,
    looks TEXT NOT NULL,          -- one per ticket, space separated; '-' means no character
    early INTEGER NOT NULL,
    regular INTEGER NOT NULL,
    total_cents INTEGER NOT NULL,
    status TEXT NOT NULL,         -- pending, submitted, confirmed, expired, cancelled
    payer TEXT,
    payment_ref TEXT,
    rejected INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    expires_at INTEGER,
    submitted_at INTEGER,
    closed_at INTEGER,
    ${columns('orders')}
  );
  CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id),
    code TEXT NOT NULL UNIQUE,
    tier TEXT NOT NULL,
    look TEXT NOT NULL,
    checked_in_at INTEGER
  );
  -- Payment screenshots. Kept apart from orders so listing orders stays quick.
  CREATE TABLE IF NOT EXISTS proofs (order_id INTEGER PRIMARY KEY REFERENCES orders(id), image BLOB NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL);
`;

function upgrade(db, edition) {
  for (const [table, added] of Object.entries(ADDED)) {
    const have = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    for (const [name, type] of added) if (!have.includes(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`);
  }
  const fill = db.prepare('UPDATE orders SET event = ?, contact_key = ? WHERE id = ?');
  for (const o of db.prepare(`SELECT id, contact FROM orders WHERE event = ''`).all()) fill.run(edition, contactKey(o.contact), o.id);
}

export function openDb(path, edition) {
  const db = new DatabaseSync(path);
  db.exec(SCHEMA);
  upgrade(db, edition);
  return {
    q: (sql) => db.prepare(sql),
    // Run fn as one all-or-nothing change.
    tx(fn) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const out = fn();
        db.exec('COMMIT');
        return out;
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    },
  };
}
