// Everything the host dashboard shows for the current edition.
export function createReport({ q }, stock, config) {
  return () => {
    const a = stock.availability();
    // `before`: how many other paid orders this person has, at any edition.
    const orders = q(`SELECT o.*, (SELECT COUNT(*) FROM orders p WHERE p.status = 'confirmed' AND p.id != o.id
                        AND (p.contact_key = o.contact_key OR p.member_id = o.member_id)) before,
                        EXISTS (SELECT 1 FROM proofs WHERE order_id = o.id) has_proof
                      FROM orders o WHERE event = ? ORDER BY COALESCE(submitted_at, created_at) DESC`).all(config.edition);
    const all = q('SELECT * FROM tickets ORDER BY id').all();
    for (const o of orders) o.tickets = all.filter((t) => t.order_id === o.id);
    const tickets = orders.flatMap((o) => o.tickets);
    return {
      ...a,
      confirmed: tickets.length,
      checkedIn: tickets.filter((t) => t.checked_in_at).length,
      takenCents: orders.filter((o) => o.status === 'confirmed').reduce((sum, o) => sum + o.total_cents, 0),
      orders,
    };
  };
}
