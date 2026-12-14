import { pageData } from '../ui/dom.js';
import { api } from '../ui/api.js';
import { openStage } from '../ui/stage.js';
import { decode } from '../party/looks.js';

const crowd = pageData().crowd;

// If this visitor has tickets, their own characters stand at the front.
const token = localStorage.getItem('votale-order');
const order = token && await api(`/api/orders/${token}/status`).catch(() => null);
const mine = order?.status === 'confirmed' ? order.looks.filter((l) => crowd.includes(l)) : [];
for (const look of mine) crowd.splice(crowd.indexOf(look), 1);

const party = await openStage({ looks: crowd.map(decode).filter(Boolean), bottom: () => 48 });
if (party && mine.length) {
  party.setStars(mine.map(decode));
  setTimeout(() => party.celebrate(), 900);
}
