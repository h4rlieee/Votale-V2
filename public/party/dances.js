// Each dance turns the beat into a pose. `amp` goes to 0 when nobody feels like dancing.
// Arms: 0 hangs down, about 1.5 points sideways, 3 is straight up.
const { sin, cos, abs, floor, PI, min } = Math;
const hop = (b) => abs(sin(PI * b));
const snap = (b) => floor(b) + min(1, (b % 1) * 5); // quick move, then hold

export const DANCE = [
  (b) => ({ y: 0.24 * hop(b), squash: 0.1 * (hop(b) - 0.5), armL: 0.5 + 0.9 * hop(b), armR: 0.5 + 0.9 * hop(b), legL: 0, legR: 0, tilt: 0.06 * sin(PI * b), turn: 0, x: 0 }),
  (b) => ({ y: 0.07 * hop(b * 2), squash: 0.04 * sin(2 * PI * b), armL: 0.5 + 0.5 * sin(PI * b), armR: 0.5 - 0.5 * sin(PI * b), legL: 0.6 * sin(PI * b), legR: -0.6 * sin(PI * b), tilt: -0.16 * sin(PI * b), turn: 0.25 * sin(PI * b), x: 0.24 * sin(PI * b) }),
  (b) => ({ y: 0.05 * hop(b), squash: -0.06 * hop(b * 2), armL: 1.25 + 0.3 * sin(PI * b), armR: 1.25 - 0.3 * sin(PI * b), legL: 0.2 * sin(PI * b), legR: -0.2 * sin(PI * b), tilt: 0.05 * cos(PI * b), turn: 0.95 * sin(PI * b), x: 0 }),
  (b) => ({ y: 0.12 * hop(b), squash: 0.06 * (hop(b) - 0.5), armL: 2.7 + 0.4 * sin(PI * b), armR: 2.7 - 0.4 * sin(PI * b), legL: 0, legR: 0, tilt: 0.2 * sin(PI * b), turn: 0, x: 0.1 * sin(PI * b) }),
  (b) => {
    const s = snap(b), up = floor(s) % 2, part = s % 1 || 1;
    const swing = up ? part : 1 - part;
    return { y: 0, squash: 0, armL: 0.3 + 1.3 * swing, armR: 1.6 - 1.3 * swing, legL: 0.35 * swing, legR: 0.35 * (1 - swing), tilt: 0.12 * (swing - 0.5), turn: 0.9 * (swing - 0.5), x: 0 };
  },
];

// Held by the scruff, or flying through the air.
export const FLAIL = (t) => ({ y: 0, squash: 0.06, armL: 2 + sin(t * 23), armR: 2 + cos(t * 21), legL: 0.8 * sin(t * 19), legR: -0.8 * sin(t * 19), tilt: 0.12 * sin(t * 9), turn: 0, x: 0 });
// Waiting for the host to let them in.
export const WAIT = (b) => ({ y: 0, squash: 0.015 * sin(PI * b * 0.5), armL: 0.14, armR: 0.14, legL: 0, legR: 0.22 * hop(b), tilt: 0.03 * sin(PI * b * 0.25), turn: 0.25 * sin(PI * b * 0.125), x: 0 });

// Part way between two poses.
export const mix = (a, b, k) => (k >= 1 ? b : Object.fromEntries(Object.keys(b).map((n) => [n, a[n] + (b[n] - a[n]) * k])));
