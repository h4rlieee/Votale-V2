// The house has one window per ticket. Confirmed tickets are lit.
const COLS = 8;
const W = 34, H = 42, GAP = 12, PAD = 22, ROOF = 128, GROUND = 104;
const BODY = PAD * 2 + COLS * W + (COLS - 1) * GAP;

// What you can see in a lit window, drawn in a 34x42 box. Picked by window number, so it never changes.
const SCENES = [
  '<path d="M0 0h9q1 22-9 34zM34 0h-9q-1 22 9 34z"/>',
  '<circle cx="17" cy="20" r="5.5"/><path d="M6 42q0-14 11-14t11 14z"/>',
  '<path d="M16.4 0h1.2v12h-1.2z"/><circle cx="17" cy="18" r="6.5"/>',
  '',
  '<circle cx="10" cy="22" r="4.5"/><path d="M1 42q0-13 9-13t9 13z"/><circle cx="25" cy="18" r="4.5"/><path d="M16 42q0-17 9-17t9 17z"/>',
  '<path d="M12 42l1.5-9h8l1.5 9zM17 33Q8 30 8 19q9 3 9 14Q18 18 27 16q1 13-10 17z"/>',
  '',
  '<circle cx="15" cy="21" r="5"/><path d="M5 42q0-14 10-14 4 0 6-3l6-12 3 1.500-5 14q-2 4-2 13.500z"/>',
  '<path d="M0 0h34v13H0z"/>',
  '<path d="M8 42V30h18v12zM11 27h4v3h-4zM20 18h2l1 5v7h-4v-7z"/>',
  '',
];

export function house(config, lit, mine = []) {
  const n = config.capacity;
  const rows = Math.ceil(n / COLS);
  const top = ROOF + PAD;
  const floor = top + rows * (H + GAP) + GROUND;
  const mid = BODY / 2;
  const on = new Set(lit);
  const own = new Set(mine);

  let windows = '';
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / COLS);
    const inRow = Math.min(COLS, n - row * COLS);
    const left = (BODY - inRow * W - (inRow - 1) * GAP) / 2;
    const x = left + (i % COLS) * (W + GAP);
    const y = top + row * (H + GAP);
    const no = i + 1;
    const cls = ['win', `tone${(no * 7) % 4}`, on.has(no) && 'on', own.has(no) && 'mine'].filter(Boolean).join(' ');
    windows += `<g class="${cls}" data-no="${no}" transform="translate(${x} ${y})"><rect class="pane" width="${W}" height="${H}"/><g class="scene">${SCENES[(no * 5) % SCENES.length]}</g><path class="bar" d="M17 0v${H}M0 14h${W}"/><path class="sill" d="M-3 ${H}h${W + 6}v3h-${W + 6}z"/></g>`;
  }

  const label = `A house with ${n} windows, ${on.size} of them lit`;
  return `<svg class="house" viewBox="-40 0 ${BODY + 80} ${floor + 34}" role="img" aria-label="${label}">
  <path class="chimney" d="M${BODY - 92} 20h34v70h-34z"/>
  <path class="roof" d="M-16 ${ROOF}L${mid} 6L${BODY + 16} ${ROOF}z"/>
  <circle class="attic" cx="${mid}" cy="84" r="27"/>
  <text class="attic-text" x="${mid}" y="92" text-anchor="middle">${config.edition}</text>
  <path class="wall" d="M0 ${ROOF}h${BODY}v${floor - ROOF}H0z"/>
  ${windows}
  <path class="spill" d="M${mid - 30} ${floor}h60l42 34h-144z"/>
  <path class="frame" d="M${mid - 37} ${floor - 94}h74v94h-74z"/>
  <path class="door" d="M${mid - 30} ${floor - 87}h60v87h-60z"/>
  <path class="leaf" d="M${mid - 30} ${floor - 87}l22 7v80l-22 0z"/>
  <path class="step" d="M${mid - 46} ${floor - 4}h92v6h-92z"/>
</svg>`;
}
