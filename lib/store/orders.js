import { StoreError } from './errors.js';
import { code, secret } from './codes.js';
import { contactKey } from './contact.js';

const HOUR = 3_600_000;

export function createOrders({ q, tx }, stock, members, config, now) {
  const hold = () => now() + config.holdHours * HOUR;
  const close = (id, status) => q('UPDATE orders SET status = ?, closed_at = ? WHERE id = ?').run(status, now(), id);

  function byToken(token) {
    stock.sweep();
    return q('SELECT * FROM orders WHERE token = ?').get(token);
  }
  function needToken(token) {
    const order = byToken(token);
    if (!order) throw new StoreError('missing', 'We can’t find that order.');
    return order;
  }
  function needId(id) {
    stock.sweep();
    const order = q('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) throw new StoreError('missing', 'That order no longer exists.');
    return order;
  }

  return {
    byToken,
    ticketsFor: (orderId) => q('SELECT * FROM tickets WHERE order_id = ? ORDER BY id').all(orderId),
    // Characters of everyone who has paid. Looks only: no names leave the server through this.
    crowd: () => q(`SELECT t.look FROM tickets t JOIN orders o ON o.id = t.order_id
                    WHERE o.event = ? AND t.look != '-' ORDER BY t.id`).all(config.edition).map((t) => t.look),

    create({ name, contact, looks, expectedCents, memberCode, join = false }) {
      return tx(() => {
        const qty = looks.length;
        // The price needs the code. A matching phone or email only links the order to the member.
        const pays = memberCode ? members.byCode(memberCode) : null;
        // Members don't have to type their details again.
        name ||= pays?.name;
        contact ||= pays?.contact;
        if (memberCode && !pays) throw new StoreError('member', 'That member code isn’t right. Check it, or remove it to order at the normal price.');
        const a = { ...stock.availability(), memberLeft: pays ? members.allowance(pays.id) : 0 };
        if (a.closed) throw new StoreError('closed', 'Ticket sales have closed.');
        if (qty > a.left) {
          throw new StoreError('stock', a.left ? `Only ${a.left} left. Choose fewer tickets.` : 'Tickets just sold out.', { availability: a });
        }
        const price = stock.quote(qty, a);
        // Never charge more than the guest saw when they pressed the button.
        if (price.totalCents !== expectedCents) {
          throw new StoreError('price', 'The price changed while you were here. Check the new total, then order again.', { availability: a });
        }
        const token = secret();
        q(`INSERT INTO orders (token, ref, name, contact, contact_key, event, member_id, looks, member, early, regular, total_cents, wants_member, status, created_at, expires_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`)
          .run(token, `VOT-${code(5)}`, name, contact, contactKey(contact), config.edition, (pays ?? members.byContact(contact))?.id ?? null,
            looks.join(' '), price.member, price.early, price.regular, price.totalCents, join && !pays ? 1 : 0, now(), hold());
        return token;
      });
    },

    // `proof` is the screenshot. Reporting again replaces the earlier one.
    reportPayment(token, { payer, proof }) {
      return tx(() => {
        const order = needToken(token);
        if (order.status !== 'pending') throw new StoreError('state', 'This order has changed. Reload the page to see where it stands.');
        q(`UPDATE orders SET status = 'submitted', payer = ?, submitted_at = ? WHERE id = ?`).run(payer, now(), order.id);
        q('INSERT OR REPLACE INTO proofs (order_id, image) VALUES (?, ?)').run(order.id, proof);
      });
    },
    proof: (id) => q('SELECT image FROM proofs WHERE order_id = ?').get(id)?.image,

    guestCancel(token) {
      const order = needToken(token);
      if (order.status !== 'pending') throw new StoreError('state', 'This order can no longer be cancelled here. Message the host instead.');
      close(order.id, 'cancelled');
    },

    confirm(id) {
      return tx(() => {
        const order = needId(id);
        if (order.status === 'confirmed') return;
        const looks = order.looks.split(' ');
        // Expired or cancelled orders gave their tickets back, so a late payment needs room.
        if (['expired', 'cancelled'].includes(order.status) && stock.availability().left < looks.length) {
          throw new StoreError('stock', `Not enough tickets left to confirm this order (needs ${looks.length}).`);
        }
        close(id, 'confirmed');
        if (order.wants_member) members.join(order);
        looks.forEach((look, i) => {
          q('INSERT INTO tickets (order_id, code, tier, look) VALUES (?, ?, ?, ?)')
            .run(id, code(10), i < order.member ? 'member' : i < order.member + order.early ? 'early' : 'regular', look);
        });
      });
    },

    // Host couldn't find the transfer: give the guest a fresh hold to sort it out.
    reject(id) {
      if (needId(id).status !== 'submitted') throw new StoreError('state', 'This order has already moved on.');
      q(`UPDATE orders SET status = 'pending', rejected = 1, expires_at = ? WHERE id = ?`).run(hold(), id);
    },

    hostCancel(id) {
      return tx(() => {
        needId(id);
        q('DELETE FROM tickets WHERE order_id = ?').run(id);
        close(id, 'cancelled');
      });
    },
  };
}
