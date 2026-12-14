import { openDb } from './db.js';
import { createStock } from './stock.js';
import { createOrders } from './orders.js';
import { createMembers } from './members.js';
import { createDoor } from './door.js';
import { createReport } from './report.js';
import { createSessions } from './sessions.js';

export { StoreError } from './errors.js';

// `now` can be replaced in tests to move time forward.
export function createStore(path, config, now = () => Date.now()) {
  const db = openDb(path, config.edition);
  const stock = createStock(db, config, now);
  const members = createMembers(db, config, now);
  return {
    stock,
    members,
    orders: createOrders(db, stock, members, config, now),
    door: createDoor(db, config, now),
    report: createReport(db, stock, config),
    sessions: createSessions(db, now),
  };
}
