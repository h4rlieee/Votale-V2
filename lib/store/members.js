// People the host wants to remember from one party to the next.
import { StoreError } from './errors.js';
import { code } from './codes.js';
import { contactKey } from './contact.js';

const tidy = (raw) => String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '');

export function createMembers({ q, tx }, config, now) {
  const byContact = (contact) => q('SELECT * FROM members WHERE contact_key = ?').get(contactKey(contact));
  const byCode = (raw) => q('SELECT * FROM members WHERE code = ?').get(tidy(raw));
  // Past orders with the same phone or email become part of their history.
  const link = (id, key) => q('UPDATE orders SET member_id = ? WHERE contact_key = ? AND member_id IS NULL').run(id, key);

  function need(id) {
    const member = q('SELECT * FROM members WHERE id = ?').get(id);
    if (!member) throw new StoreError('missing', 'That member no longer exists.');
    return member;
  }
  function free(contact, id) {
    const other = byContact(contact);
    if (other && other.id !== id) throw new StoreError('exists', `${other.name} is already a member with that phone or email.`);
  }

  function insert({ name, contact, notes = '', order = null }) {
    const key = contactKey(contact);
    const { lastInsertRowid: id } = q('INSERT INTO members (code, name, contact, contact_key, notes, created_at, joined_order) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(code(8), name, contact, key, notes, now(), order);
    link(id, key);
    return need(id);
  }
  // People who sign up at checkout get their price from the next edition on. Anyone the host adds gets it straight away.
  const startsNext = (id) => Boolean(q('SELECT 1 FROM members m JOIN orders o ON o.id = m.joined_order WHERE m.id = ? AND o.event = ?').get(id, config.edition));

  return {
    byCode,
    byContact,
    byId: (id) => q('SELECT * FROM members WHERE id = ?').get(id),
    startsNext,
    // How many more member-price tickets they can buy for this edition.
    allowance(id) {
      if (startsNext(id)) return 0;
      const { used } = q(`SELECT COALESCE(SUM(member),0) used FROM orders
                          WHERE member_id = ? AND event = ? AND status IN ('pending','submitted','confirmed')`).get(id, config.edition);
      return Math.max(0, config.member.ticketsEach - used);
    },

    add: (details) => tx(() => { free(details.contact); return insert(details); }),
    // Signing up at checkout takes effect once the order is paid. Called while confirming it.
    join(order) {
      if (!order.member_id && !byContact(order.contact)) insert({ name: order.name, contact: order.contact, order: order.id });
    },
    update: (id, { name, contact, notes }) => tx(() => {
      need(id);
      free(contact, id);
      const key = contactKey(contact);
      q('UPDATE members SET name = ?, contact = ?, contact_key = ?, notes = ? WHERE id = ?').run(name, contact, key, notes, id);
      link(id, key);
    }),
    // Their orders stay; they just stop being tied to a member.
    remove: (id) => { need(id); q('DELETE FROM members WHERE id = ?').run(id); },

    list() {
      const orders = q(`SELECT o.*, (SELECT COUNT(checked_in_at) FROM tickets WHERE order_id = o.id) inside
                        FROM orders o WHERE member_id IS NOT NULL ORDER BY created_at DESC`).all();
      return q('SELECT * FROM members ORDER BY name COLLATE NOCASE').all()
        .map((m) => ({ ...m, orders: orders.filter((o) => o.member_id === m.id) }));
    },
    // Not members yet, but they've paid for two orders or more. The name is from their latest one.
    repeats: () => q(`SELECT name, contact, MAX(created_at) last, COUNT(*) orders, SUM(member + early + regular) tickets, SUM(total_cents) cents
                      FROM orders WHERE status = 'confirmed' AND member_id IS NULL
                      GROUP BY contact_key HAVING COUNT(*) > 1 ORDER BY orders DESC, last DESC`).all(),
  };
}
