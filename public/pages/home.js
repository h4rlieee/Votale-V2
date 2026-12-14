import { $, pageData } from '../ui/dom.js';
import { api } from '../ui/api.js';
import { Sign } from '../sign/sign.js';
import { ticketForm } from '../ui/ticket-form.js';
import { CAST } from '../party/looks.js';

const data = pageData();
if (data.open) ticketForm(data);

// The lit sign replaces the plain heading. Without 3D graphics the heading simply stays.
Sign.open($('#sign'), {
  name: data.name, edition: data.edition, looks: CAST,
  space: () => ({ top: $('#hero-nav').offsetHeight, bottom: $('#hero-bar').offsetHeight, side: parseFloat(getComputedStyle($('#hero-bar')).marginLeft) }),
}).then((sign) => {
  $('#hero').classList.add('lit');
  const button = $('#light');
  button.hidden = false;
  button.addEventListener('click', () => {
    const on = sign.toggle();
    button.textContent = on ? 'Light on' : 'Light off';
    button.setAttribute('aria-pressed', String(on));
  });
}).catch((err) => console.warn('Showing the plain heading:', err.message));

// Remember this visitor's order so they can find it again.
const saved = localStorage.getItem('votale-order');
if (saved) {
  api(`/api/orders/${saved}/status`).then(({ status }) => {
    if (status === 'expired' || status === 'cancelled') return localStorage.removeItem('votale-order');
    $('#my-order').href = `/order/${saved}`;
    $('#my-order').hidden = false;
  }).catch((err) => { if (err.status === 404) localStorage.removeItem('votale-order'); });
}
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
