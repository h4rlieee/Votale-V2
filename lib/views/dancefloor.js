import { page, brand, esc, data } from './layout.js';
import { plural } from '../format.js';

// The 3D room where confirmed guests' characters dance.
export const dancefloorView = ({ config }, crowd) => page(config, {
  title: `Dancefloor, ${config.name} ${config.edition}`,
  cls: 'dancefloor', styles: ['stage'], script: 'dancefloor', party: true,
  body: `
<h1 class="title">The ${esc(config.name)} ${esc(config.edition)} dancefloor</h1>
<div class="stage" id="stage">
  <canvas id="party" role="img" aria-label="A dancefloor with ${plural(crowd.length, 'character')} and a band of furniture"></canvas>
  <div class="stage-bar">
    <div>${brand(config)}</div>
    <div>
      <button type="button" class="soft" id="sound" aria-pressed="false">Sound off</button>
      <button type="button" class="soft" id="lights">Lights</button>
    </div>
  </div>
  <div class="band" role="group" aria-label="Music, played by the furniture" id="band"></div>
  <p class="caption">${crowd.length ? `${plural(crowd.length, 'character')} on the floor.` : 'Nobody’s here yet.'} Tap the furniture to change the music, or drag anyone around.</p>
</div>
${data('page-data', { crowd })}`,
});
