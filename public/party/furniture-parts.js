// The shapes of the furniture. No behaviour here.
import { place, ball, box, pill, tin, ring, spun } from './geometry.js';

const HALF = Math.PI / 2;
const { sin, cos } = Math;
const BLACK = '#1f1719', WHITE = '#f6f0f0', RED = '#d8142f', STEEL = '#b9b1b4';

const cone = (r, y) => [
  place(ring(r, 0.035), STEEL, [0, y, 0.55]),
  place(spun([[0, -0.1], [r * 0.4, -0.09], [r * 0.96, 0.03]]), RED, [0, y, 0.53], [HALF, 0, 0]),
  place(ball(r * 0.32), BLACK, [0, y, 0.49]),
];
export const speaker = () => [
  place(box(1.45, 2.5, 1.1, 0.06), BLACK, [0, 1.33, 0]), ...cone(0.5, 0.86), ...cone(0.28, 1.92),
  ...[-0.55, 0.55].map((x) => place(box(0.16, 0.1, 0.9, 0.02), STEEL, [x, 0.05, 0])),
];

export const fridge = () => [
  place(box(1.45, 2.6, 1.2, 0.14), WHITE, [0, 1.4, 0]), place(box(1.36, 0.025, 0.04, 0.01), '#b8adaf', [0, 1.84, 0.59]),
  place(pill(0.03, 0.36), BLACK, [-0.54, 2.16, 0.67]), place(pill(0.03, 0.62), BLACK, [-0.54, 1.36, 0.67]),
  place(box(0.34, 0.07, 0.03, 0.01), RED, [0.4, 2.42, 0.6]),
  ...[-0.5, 0.5].map((x) => place(box(0.16, 0.12, 0.9, 0.02), BLACK, [x, 0.06, 0])),
];

export const lamp = () => [
  place(tin(0.46, 0.48, 0.06, 40), BLACK, [0, 0.03, 0]), place(tin(0.028, 0.028, 2.6), BLACK, [0, 1.35, 0]),
  place(spun([[0.5, 3.1], [0.64, 2.42], [0.62, 2.42], [0.48, 3.1], [0.5, 3.1]], false), WHITE), place(ball(0.17), '#ffffff', [0, 2.64, 0]),
];

const leaf = (turn, lean, len, tone) => place(ball(0.5, 18), tone, [sin(turn * 1.26) * lean, 0.95 + len * 0.55, cos(turn * 1.26) * lean], [cos(turn * 1.26) * lean, 0, -sin(turn * 1.26) * lean], [0.36, len, 0.1]);
export const plant = () => [
  place(spun([[0, 0], [0.42, 0], [0.5, 0.75], [0.44, 0.75], [0.4, 0.64], [0, 0.64]], false), WHITE),
  ...[0, 1, 2, 3, 4].map((i) => leaf(i, 0.52, 1.7, i % 2 ? '#2f5a45' : '#244636')), leaf(5, 0.18, 2.3, '#2f5a45'), leaf(7.3, 0.28, 2, '#39694f'),
];

export const turntable = () => [
  place(box(2, 0.62, 1, 0.04), WHITE, [0, 0.72, 0]), place(box(0.02, 0.5, 0.02, 0.005), '#b8adaf', [0, 0.72, 0.5]),
  ...[[-0.86, 0.36], [0.86, 0.36], [-0.86, -0.36], [0.86, -0.36]].map(([x, z]) => place(tin(0.04, 0.03, 0.42), BLACK, [x, 0.21, z])),
  place(box(1.3, 0.14, 0.92, 0.03), BLACK, [-0.1, 1.1, 0]), place(tin(0.07, 0.07, 0.12), STEEL, [0.42, 1.22, -0.28]),
  place(pill(0.018, 0.5), STEEL, [0.3, 1.27, -0.02], [HALF, 0, 0.42]), place(box(0.3, 0.22, 0.4, 0.03), RED, [0.8, 1.14, -0.1]),
];
export const record = () => [
  place(tin(0.4, 0.4, 0.03, 48), '#120d0f'), place(ring(0.3, 0.006), '#4a3f43', [0, 0.016, 0], [HALF, 0, 0]), place(ring(0.22, 0.006), '#4a3f43', [0, 0.016, 0], [HALF, 0, 0]),
  place(tin(0.14, 0.14, 0.04, 32), RED), place(box(0.05, 0.045, 0.1, 0.01), WHITE, [0, 0.002, 0.08]),
];
