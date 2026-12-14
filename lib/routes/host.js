// What the host can do. Everything except signing in needs a session.
import { HttpError, json, readJson, send } from '../http.js';
import { describe } from '../../public/shared/quote.js';

const TIERS = { member: 'Member', early: 'Early bird', regular: 'Regular' };

// A leading = + - @ would run as a formula when the guest list is opened in a spreadsheet.
const csv = (v) => `"${String(v ?? '').replace(/^[=+\-@\t]/, "'$&").replaceAll('"', '""')}"`;

export const hostRoutes = ({ store: { orders, door, report }, auth, format: f, config, limit }) => {
  const host = (handler) => (req, res, ...rest) => { auth.needHost(req); return handler(req, res, ...rest); };

  const orderRow = (o) => ({
    id: o.id, token: o.token, ref: o.ref, name: o.name, contact: o.contact, status: o.status,
    qty: o.member + o.early + o.regular, split: describe(o), isMember: o.member_id !== null, joining: Boolean(o.wants_member), before: o.before, payer: o.payer, rejected: Boolean(o.rejected), hasProof: Boolean(o.has_proof),
    total: f.money(o.total_cents),
    expires: o.expires_at && f.stamp(o.expires_at),
    submitted: o.submitted_at && f.stamp(o.submitted_at),
    inside: o.tickets.filter((t) => t.checked_in_at).length,
  });

  return [
    ['POST', /^\/api\/host\/login$/, async (req, res) => {
      const { passcode } = await readJson(req);
      limit(`login:${req.socket.remoteAddress}`, 10, 900_000);
      json(res, {}, 200, auth.signIn(req, passcode));
    }],
    ['POST', /^\/api\/host\/logout$/, async (req, res) => {
      await readJson(req);
      json(res, {}, 200, auth.signOut(req));
    }],
    ['GET', /^\/api\/host\/summary$/, host((req, res) => {
      const r = report();
      json(res, { ...r, capacity: config.capacity, taken: f.money(r.takenCents), orders: r.orders.map(orderRow) });
    })],
    ['POST', /^\/api\/host\/orders\/(\d+)\/(confirm|reject|cancel)$/, host(async (req, res, id, action) => {
      await readJson(req);
      ({ confirm: orders.confirm, reject: orders.reject, cancel: orders.hostCancel })[action](Number(id));
      json(res, {});
    })],
    ['GET', /^\/api\/host\/orders\/(\d+)\/proof$/, host((req, res, id) => {
      const image = orders.proof(Number(id));
      if (!image) throw new HttpError(404, 'This order has no screenshot.');
      send(res, 200, image, 'image/jpeg');
    })],
    ['GET', /^\/api\/host\/count$/, host((req, res) => json(res, door.count()))],
    ['POST', /^\/api\/host\/checkin$/, host(async (req, res) => {
      const out = door.checkIn((await readJson(req)).code ?? '');
      json(res, { ...out, at: out.at && f.time(out.at), ...door.count() });
    })],
    ['POST', /^\/api\/host\/checkin\/undo$/, host(async (req, res) => {
      door.undo(String((await readJson(req)).code ?? ''));
      json(res, door.count());
    })],
    ['GET', /^\/api\/host\/guests\.csv$/, host((req, res) => {
      const rows = [['Name', 'Contact', 'Order', 'Ticket code', 'Type', 'Member', 'Checked in']];
      for (const o of report().orders) for (const t of o.tickets) {
        rows.push([o.name, o.contact, o.ref, t.code, TIERS[t.tier], o.member_id ? 'Yes' : '', t.checked_in_at ? f.stamp(t.checked_in_at) : '']);
      }
      send(res, 200, '\ufeff' + rows.map((r) => r.map(csv).join(',')).join('\r\n'), 'text/csv; charset=utf-8', { 'Content-Disposition': 'attachment; filename="votale-guests.csv"' });
    })],
  ];
};
