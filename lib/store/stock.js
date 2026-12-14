// What's left and what it costs, for the current edition.
import { pricesOf, quote } from '../../public/shared/quote.js';

export function createStock({ q }, config, now) {
  const sweep = () =>
    q(`UPDATE orders SET status = 'expired', closed_at = ?1 WHERE status = 'pending' AND expires_at <= ?1`).run(now());

  function availability() {
    sweep();
    const held = q(`SELECT COALESCE(SUM(early),0) early, COALESCE(SUM(early + regular + member),0) total
                    FROM orders WHERE event = ? AND status IN ('pending','submitted','confirmed')`).get(config.edition);
    const left = Math.max(0, config.capacity - held.total);
    return {
      left,
      earlyLeft: Math.min(left, Math.max(0, (config.earlyBird?.quantity ?? 0) - held.early)),
      closed: now() >= Date.parse(config.salesCloseAt),
    };
  }

  const prices = pricesOf(config);
  return { sweep, availability, quote: (qty, a = availability()) => quote(qty, a, prices) };
}
