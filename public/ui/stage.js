// Starts the 3D room and wires up its switches. If 3D isn't available the page still sells tickets.
import { $, h } from './dom.js';
import { currentTheme, nextTheme, paintPage } from '../party/themes.js';
import { BAND_NAMES } from '../party/band-names.js';

export async function openStage(options) {
  paintPage(currentTheme());
  let party = null;
  const band = $('#band');
  const buttons = Object.fromEntries(BAND_NAMES.map(({ layer, name, sound }) => {
    const b = h('button', { type: 'button', class: 'soft', 'aria-pressed': 'true', onclick: () => party?.toggleLayer(layer) }, `${name}: ${sound}`);
    band.append(b);
    return [layer, b];
  }));

  try {
    const { Party } = await import('../party/party.js');
    party = new Party($('#party'), { ...options, onLayer: (layer, on) => buttons[layer].setAttribute('aria-pressed', String(on)) });
  } catch (err) {
    console.error(err);
    document.body.classList.add('no-3d');
  }

  $('#lights').addEventListener('click', () => (party ? party.flipLights() : paintPage(nextTheme())));
  const sound = $('#sound');
  sound.hidden = !party;
  sound.addEventListener('click', async () => {
    const on = await party.toggleSound();
    sound.textContent = on ? 'Sound on' : 'Sound off';
    sound.setAttribute('aria-pressed', String(on));
  });
  return party;
}
