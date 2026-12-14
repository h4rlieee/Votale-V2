// The checkout: how many, who you are, and optionally a membership.
import { $, showError } from './dom.js';
import { api } from './api.js';
import { memberCode } from './member-code.js';
import { quote, describe } from '../shared/quote.js';
import { encode, NO_LOOK } from '../party/looks.js';

export function ticketForm({ stock, max, prices, currency, locale }) {
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol', trailingZeroDisplay: 'stripIfInteger' });
  const form = $('#order');
  let qty = 1;
  let maker = null;
  let member = null;
  const most = () => Math.min(max, stock.left);
  const price = () => quote(qty, { earlyLeft: stock.earlyLeft, memberLeft: member?.left }, prices);

  function refresh() {
    qty = Math.max(1, Math.min(qty, most()));
    const p = price();
    $('#qty').textContent = qty;
    $('#less').disabled = qty <= 1;
    $('#more').disabled = qty >= most();
    $('#split').textContent = describe(p);
    $('#total').textContent = money.format(p.totalCents / 100);
    $('#details').hidden = Boolean(member?.code); // members are already known
    if (maker && maker.looks.length !== qty) maker.resize(qty);
  }
  const step = (by) => { qty += by; refresh(); };
  $('#less').addEventListener('click', () => step(-1));
  $('#more').addEventListener('click', () => step(1));

  // Without 3D graphics the form works the same, just without characters.
  import('./maker.js').then(({ Maker }) => { maker = new Maker(); refresh(); })
    .catch((err) => { console.warn('No characters:', err.message); maker = null; $('.studio').hidden = true; });

  member = memberCode({ onChange: refresh, onError: showError });
  refresh();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { name, contact, join } = form.elements;
    if (!member.code) {
      if (!name.value.trim()) return showError('Enter your name.', name);
      if (contact.value.trim().length < 5) return showError('Enter a phone number or email.', contact);
    }
    showError('');
    $('#buy').disabled = true;
    try {
      const who = member.code ? { memberCode: member.code } : { name: name.value, contact: contact.value, join: join.checked };
      const looks = maker ? maker.looks.map(encode) : Array(qty).fill(NO_LOOK);
      const { token } = await api('/api/orders', { ...who, looks, expectedCents: price().totalCents });
      localStorage.setItem('votale-order', token);
      location.href = `/order/${token}`;
    } catch (err) {
      if (err.availability) {
        Object.assign(stock, { left: err.availability.left, earlyLeft: err.availability.earlyLeft });
        if (!stock.left) return location.reload();
        await member.refresh();
        refresh();
      }
      showError(err.message);
      $('#buy').disabled = false;
    }
  });
}
