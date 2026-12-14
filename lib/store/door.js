export function createDoor({ q }, config, now) {
  const tickets = 'tickets t JOIN orders o ON o.id = t.order_id';
  return {
    checkIn(raw) {
      const clean = String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
      // Tickets from an earlier edition don't open this door.
      const ticket = q(`SELECT t.*, o.name, o.member_id, o.member + o.early + o.regular AS party
                        FROM ${tickets} WHERE t.code = ? AND o.event = ?`).get(clean, config.edition);
      if (!ticket) return { result: 'unknown' };
      const { changes } = q('UPDATE tickets SET checked_in_at = ? WHERE id = ? AND checked_in_at IS NULL').run(now(), ticket.id);
      const { n: inside } = q('SELECT COUNT(*) n FROM tickets WHERE order_id = ? AND checked_in_at IS NOT NULL').get(ticket.order_id);
      const { name, code, look, party, checked_in_at: at } = ticket;
      return { result: changes ? 'in' : 'used', name, code, look, party, inside, at, member: ticket.member_id !== null };
    },
    undo: (ticketCode) => q('UPDATE tickets SET checked_in_at = NULL WHERE code = ?').run(ticketCode),
    count: () => q(`SELECT COUNT(*) confirmed, COUNT(t.checked_in_at) checkedIn FROM ${tickets} WHERE o.event = ?`).get(config.edition),
  };
}
