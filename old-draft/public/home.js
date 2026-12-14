import { $, api, showError } from './shared.js';

const saved = localStorage.getItem('votale-order');
if (saved) {
  api(`/api/orders/${saved}/status`).then(({ status }) => {
    if (status === 'expired' || status === 'cancelled') return localStorage.removeItem('votale-order');
    const link = $('#my-order');
    link.href = `/order/${saved}`;
    link.hidden = false;
  }).catch((err) => { if (err.status === 404) localStorage.removeItem('votale-order'); });
}

const form = $('#order');
if (form) {
  const d = form.dataset;
  const state = { qty: 1, left: +d.left, earlyLeft: +d.earlyLeft };
  const money = new Intl.NumberFormat(d.locale, { style: 'currency', currency: d.currency, trailingZeroDisplay: 'stripIfInteger' });
  const fmt = (cents) => money.format(cents / 100);

  // Fixed order, so adding a ticket lights one more window rather than reshuffling them all.
  const scatter = (n) => (n * n * 31 + n * 17) % 101;
  const dark = [...document.querySelectorAll('.win:not(.on)')].sort((a, b) => scatter(a.dataset.no) - scatter(b.dataset.no));

  const price = () => {
    const early = Math.min(state.qty, state.earlyLeft);
    const regular = state.qty - early;
    return { early, regular, cents: early * d.early + regular * d.regular };
  };

  function render() {
    const max = Math.min(+d.max, state.left);
    state.qty = Math.max(1, Math.min(state.qty, max));
    const p = price();
    $('#qty').textContent = state.qty;
    $('[data-step="-1"]').disabled = state.qty <= 1;
    $('[data-step="1"]').disabled = state.qty >= max;
    $('#split').textContent = [p.early && `${p.early} early bird`, p.regular && `${p.regular} regular`].filter(Boolean).join(' + ');
    $('#total').textContent = fmt(p.cents);
    $('#cta').textContent = `${state.qty} ticket${state.qty === 1 ? '' : 's'}`;
    dark.forEach((w, i) => w.classList.toggle('try', i < state.qty));
  }

  form.addEventListener('click', (e) => {
    const step = e.target.closest('[data-step]')?.dataset.step;
    if (step) { state.qty += Number(step); render(); }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { name, contact } = form.elements;
    if (!name.value.trim()) return showError('Enter your name.', name);
    if (contact.value.trim().length < 5) return showError('Enter a phone number or email.', contact);
    showError('');
    const button = $('.primary', form);
    button.disabled = true;
    try {
      const { token } = await api('/api/orders', { name: name.value, contact: contact.value, qty: state.qty, expectedCents: price().cents });
      localStorage.setItem('votale-order', token);
      location.href = `/order/${token}`;
    } catch (err) {
      if (err.availability) {
        Object.assign(state, { left: err.availability.left, earlyLeft: err.availability.earlyLeft });
        if (!state.left) return location.reload();
        render();
      }
      showError(err.message);
      button.disabled = false;
    }
  });
  // Coming back with the Back button restores the page with the button still disabled.
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
  render();
}
