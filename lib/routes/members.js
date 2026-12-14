// Looking up a member code (guests) and looking after the member list (host).
import { HttpError, json, readJson, text } from '../http.js';
import { describe } from '../../public/shared/quote.js';

export const memberRoutes = ({ store: { members }, auth, format: f, limit }) => {
  const host = (handler) => (req, res, ...rest) => { auth.needHost(req); return handler(req, res, ...rest); };

  function details(b) {
    const member = { name: text(b.name, 80), contact: text(b.contact, 120), notes: text(b.notes, 500) };
    if (!member.name) throw new HttpError(400, 'Enter their name.');
    if (member.contact.length < 5) throw new HttpError(400, 'Enter their phone number or email.');
    return member;
  }

  const row = (m) => {
    const paid = m.orders.filter((o) => o.status === 'confirmed');
    return {
      id: m.id, name: m.name, contact: m.contact, notes: m.notes, code: m.code, since: f.date(m.created_at), signedUp: m.joined_order !== null,
      tickets: paid.reduce((n, o) => n + o.member + o.early + o.regular, 0),
      spent: f.money(paid.reduce((n, o) => n + o.total_cents, 0)),
      attended: new Set(m.orders.filter((o) => o.inside).map((o) => o.event)).size,
      orders: m.orders.map((o) => ({ ref: o.ref, event: o.event, date: f.date(o.created_at), split: describe(o), total: f.money(o.total_cents), status: o.status, inside: o.inside })),
    };
  };

  return [
    ['POST', /^\/api\/member$/, async (req, res) => {
      const b = await readJson(req);
      limit(`member:${req.socket.remoteAddress}`, 20, 900_000);
      const member = members.byCode(text(b.code, 20));
      if (!member) throw new HttpError(404, 'That member code isn’t right. Check it and try again.');
      json(res, { name: member.name.split(' ')[0], code: member.code, left: members.allowance(member.id), startsNext: members.startsNext(member.id) });
    }],

    ['GET', /^\/api\/host\/members$/, host((req, res) => json(res, {
      members: members.list().map(row),
      repeats: members.repeats().map((r) => ({ name: r.name, contact: r.contact, orders: r.orders, tickets: r.tickets, spent: f.money(r.cents) })),
    }))],
    ['POST', /^\/api\/host\/members$/, host(async (req, res) => {
      json(res, { code: members.add(details(await readJson(req))).code }, 201);
    })],
    ['POST', /^\/api\/host\/members\/(\d+)$/, host(async (req, res, id) => {
      members.update(Number(id), details(await readJson(req)));
      json(res, {});
    })],
    ['POST', /^\/api\/host\/members\/(\d+)\/remove$/, host(async (req, res, id) => {
      await readJson(req);
      members.remove(Number(id));
      json(res, {});
    })],
  ];
};
