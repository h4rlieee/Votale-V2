// What guests can do.
import { HttpError, json, readJson, text, visitor } from '../http.js';
import { readProof, MAX_REQUEST } from '../proof.js';
import { decode, NO_LOOK } from '../../public/party/looks.js';

export const orderRoutes = ({ store: { orders }, config, limit }) => [
  ['POST', /^\/api\/orders$/, async (req, res) => {
    const b = await readJson(req);
    const name = text(b.name, 80), contact = text(b.contact, 120);
    const memberCode = text(b.memberCode, 20);
    if (!name && !memberCode) throw new HttpError(400, 'Enter your name.');
    if (contact.length < 5 && !memberCode) throw new HttpError(400, 'Enter a phone number or email.');
    if (!Array.isArray(b.looks) || !b.looks.length || b.looks.length > config.maxPerOrder) throw new HttpError(400, `Choose between 1 and ${config.maxPerOrder} tickets.`);
    if (!b.looks.every((l) => l === NO_LOOK || decode(l))) throw new HttpError(400, 'One of your characters didn’t come through properly. Change something on it and try again.');
    limit(`order:${visitor(req)}`, 20, 3_600_000); // people on the same Wi-Fi share an address
    json(res, { token: orders.create({ name, contact, looks: b.looks, expectedCents: b.expectedCents, memberCode, join: b.join === true }) }, 201);
  }],
  ['GET', /^\/api\/orders\/([\w-]+)\/status$/, (req, res, token) => {
    const order = orders.byToken(token);
    if (!order) throw new HttpError(404, 'No such order.');
    json(res, { status: order.status, looks: order.looks.split(' ') });
  }],
  ['POST', /^\/api\/orders\/([\w-]+)\/paid$/, async (req, res, token) => {
    if (!orders.byToken(token)) throw new HttpError(404, 'We can’t find that order.');
    limit(`paid:${token}`, 10, 3_600_000);
    const b = await readJson(req, MAX_REQUEST);
    const payer = text(b.payer, 80);
    if (!payer) throw new HttpError(400, 'Enter the name on the account you paid from.');
    orders.reportPayment(token, { payer, proof: readProof(b.proof) });
    json(res, {});
  }],
  ['POST', /^\/api\/orders\/([\w-]+)\/cancel$/, async (req, res, token) => {
    await readJson(req);
    orders.guestCancel(token);
    json(res, {});
  }],
];
