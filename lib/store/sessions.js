export const createSessions = ({ q }, now) => ({
  add(hash, ttl) {
    q('DELETE FROM sessions WHERE expires_at <= ?').run(now());
    q('INSERT INTO sessions VALUES (?, ?)').run(hash, now() + ttl);
  },
  has: (hash) => Boolean(q('SELECT 1 FROM sessions WHERE hash = ? AND expires_at > ?').get(hash, now())),
  drop: (hash) => q('DELETE FROM sessions WHERE hash = ?').run(hash),
});
