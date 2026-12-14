import { send } from '../http.js';
import { homeView } from '../views/home.js';
import { orderView } from '../views/order.js';
import { dancefloorView } from '../views/dancefloor.js';
import { loginView, ordersView, membersView, doorView } from '../views/host.js';
import { messageView } from '../views/layout.js';

export const pageRoutes = (app) => {
  const { store, auth, config } = app;
  return [
    ['GET', /^\/$/, (req, res) => send(res, 200, homeView(app, store.stock.availability()))],
    ['GET', /^\/dancefloor$/, (req, res) => send(res, 200, dancefloorView(app, store.orders.crowd()))],
    ['GET', /^\/order\/([\w-]+)$/, async (req, res, token) => {
      const order = store.orders.byToken(token);
      if (!order) return send(res, 404, messageView(config, 'No order here', 'Check that you copied the whole link.'));
      send(res, 200, await orderView(app, order, store.orders.ticketsFor(order.id), order.member_id && store.members.byId(order.member_id)));
    }],
    ['GET', /^\/host$/, (req, res) => send(res, 200, (auth.isHost(req) ? ordersView : loginView)(app))],
    ['GET', /^\/host\/members$/, (req, res) => send(res, 200, (auth.isHost(req) ? membersView : loginView)(app))],
    ['GET', /^\/host\/door$/, (req, res) => send(res, 200, (auth.isHost(req) ? doorView : loginView)(app))],
  ];
};
