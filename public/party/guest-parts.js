// What guests are made of. Each body says where its face [height, size], arms and hat go.
import * as THREE from 'three';
import { COLORS } from './looks.js';
import { place, ball, box, pill, tin, ring, spun } from './geometry.js';

const INK = '#1c1417';
const HALF = Math.PI / 2;

export const BODY = [
  { shape: () => [[pill(0.43, 0.56), [0, 1.09, 0]]], top: 1.8, hat: 0.94, sink: 0.24, face: [1.36, 1], ear: 0.45, arm: [0.42, 1.04] },
  { shape: () => [[spun([[0, 0.35], [0.4, 0.37], [0.6, 0.64], [0.52, 0.98], [0.35, 1.3], [0.33, 1.55], [0.2, 1.74], [0, 1.79]])]], top: 1.79, hat: 0.83, sink: 0.24, face: [1.4, 0.86], ear: 0.36, arm: [0.46, 1.04] },
  { shape: () => [[box(1, 1.2, 0.74, 0.15), [0, 0.97, 0]]], top: 1.57, hat: 1.02, sink: 0.02, face: [1.2, 1.2], ear: 0.52, arm: [0.5, 0.98] },
  { shape: () => [[spun([[0, 0.35], [0.48, 0.35], [0.62, 0.47], [0.55, 0.78], [0.37, 1.22], [0.22, 1.58], [0.1, 1.74], [0, 1.77]])]], top: 1.72, hat: 0.66, sink: 0.22, face: [1, 1.1], ear: 0.4, arm: [0.5, 0.82] },
  { shape: () => [[ball(0.64, 48), [0, 0.98, 0]]], top: 1.62, hat: 0.9, sink: 0.16, face: [1.1, 1], ear: 0.63, arm: [0.6, 0.95] },
];

export const featureColor = (color) => COLORS[color].features;

// Every face is drawn around 0,0 facing the camera. Small and close together, so it reads as a designed object.
const EYE = 0.115;
const eye = (x, ink, y = 0.05) => place(ball(0.043, 18), ink, [x, y, 0], [0, 0, 0], [1, 1.3, 0.5]);
const line = (ink, at, length, turn = 0) => place(pill(0.015, length), ink, at, [0, 0, HALF + turn]);
const smile = (ink, r = 0.07, y = -0.04) => place(ring(r, 0.015, Math.PI * 0.8), ink, [0, y, 0.005], [0, 0, Math.PI * 1.1]);
const lid = (x, ink) => place(ring(0.05, 0.015, Math.PI), ink, [x, 0.07, 0.005], [0, 0, Math.PI]);
const lens = (x) => place(box(0.24, 0.135, 0.06, 0.028), '#130d0f', [x, 0.05, 0.03]);
export const FACE = [
  (ink) => [eye(-EYE, ink), eye(EYE, ink), smile(ink)],
  (ink) => [eye(-EYE, ink), eye(EYE, ink), line(ink, [0, -0.1, 0.005], 0.09)],
  (ink) => [lens(-0.145), lens(0.145), place(box(0.1, 0.03, 0.04, 0.012), '#130d0f', [0, 0.085, 0.03]), line(ink, [0.01, -0.12, 0.005], 0.08, 0.14)],
  (ink) => [lid(-EYE, ink), lid(EYE, ink), smile(ink, 0.045, -0.06)],
  (ink) => [eye(-EYE, ink), line(ink, [EYE, 0.05, 0.005], 0.07), smile(ink)],
];

// Hats are built with their rim at 0,0; each body's `sink` says how far down they're pulled. Headphones are fitted instead.
const dome = (r, squash, color, y = 0) => place(new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, 0, HALF), color, [0, y, 0], [0, 0, 0], [1, squash, 1]);
export const HAT = [
  null,
  () => [dome(0.44, 1.05, '#f8f2f2', 0.06), place(tin(0.46, 0.455, 0.17), '#e4dadb', [0, 0.06, 0])],
  () => [place(spun([[0, 0.5], [0.34, 0.5], [0.38, 0.46], [0.44, 0.16], [0.6, 0.03], [0.58, 0.01], [0.42, 0.13]], false), '#231a1d'), place(tin(0.437, 0.446, 0.05), '#d8142f', [0, 0.2, 0])],
  null,
  () => [place(tin(0.68, 0.68, 0.035, 40), '#3a3033', [0, 0.02, 0], [0, 0, 0], [1, 1, 0.86]), place(spun([[0, 0.36], [0.2, 0.4], [0.36, 0.38], [0.41, 0.3], [0.44, 0.02]]), '#3a3033', [0, 0, 0], [0, 0, 0], [1, 1, 0.9]),
    place(tin(0.437, 0.452, 0.1), '#d8142f', [0, 0.08, 0], [0, 0, 0], [1, 1, 0.9])],
  () => [dome(0.45, 0.86, '#d8142f', 0.02), place(tin(0.36, 0.36, 0.04, 32), '#a00a20', [0, 0.04, 0.4], [0.12, 0, 0], [1, 1, 1.05]), place(ball(0.04, 10), '#a00a20', [0, 0.41, 0])],
];
export function headphones({ ear, face, top }) {
  const reach = (top - face[0] + 0.07) / (ear + 0.05);
  const cup = (x) => [place(tin(0.17, 0.17, 0.13), '#151012', [x, face[0], 0], [0, 0, HALF]), place(tin(0.12, 0.12, 0.15), '#d8142f', [x * 1.04, face[0], 0], [0, 0, HALF])];
  return [place(ring(ear + 0.05, 0.045, Math.PI), '#151012', [0, face[0], 0], [0, 0, 0], [1, reach, 1]), ...cup(ear + 0.05), ...cup(-ear - 0.05)];
}

export const limb = {
  arm: (color) => [place(pill(0.078, 0.36), color, [0, -0.2, 0]), place(ball(0.108, 20), color, [0, -0.44, 0])],
  leg: (color, shoes) => [place(pill(0.09, 0.26), color, [0, -0.16, 0]), place(box(0.24, 0.17, 0.37, 0.08), shoes, [0, -0.355, 0.06])],
};
