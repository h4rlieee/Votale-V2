// The band. Each piece plays one layer of the music and sits still when you switch it off.
import * as THREE from 'three';
import { merge } from './geometry.js';
import { clay } from './guest.js';
import { speaker, fridge, turntable, record, plant, lamp } from './furniture-parts.js';

const { sin, abs, exp, PI } = Math;
const pulse = (b) => exp(-(b % 1) * 5);

// `move` turns the beat into stretch, tilt and hop. Names for the buttons live in band-names.js.
export const BAND = [
  { layer: 'kick', build: speaker, height: 1.35, radius: 1.1, move: (b) => ({ stretch: 0.07 * pulse(b), wide: 0.05 * pulse(b), tilt: 0, hop: 0.04 * pulse(b) }) },
  { layer: 'bass', build: fridge, height: 1.45, radius: 1.2, move: (b) => ({ stretch: 0.02 * sin(2 * PI * b), tilt: 0.06 * sin(PI * b), hop: 0.07 * abs(sin(PI * b)) }) },
  { layer: 'clap', build: turntable, height: 0.8, radius: 1.1, spinner: { build: record, at: [-0.2, 1.2, 0], speed: 3.5 }, move: (b) => ({ stretch: -0.07 * exp(-((b + 1) % 2) * 6), tilt: 0, hop: 0 }) },
  { layer: 'chords', build: plant, height: 1.3, radius: 1, move: (b) => ({ stretch: 0.04 * sin(2 * PI * b), tilt: 0.09 * sin(PI * b * 0.5), hop: 0 }) },
  { layer: 'hat', build: lamp, height: 2.1, radius: 0.95, move: (b) => ({ stretch: -0.02 * pulse(b + 0.5), tilt: 0.06 * sin(2 * PI * b), hop: 0.07 * pulse(b + 0.5) }) },
];

const solid = (build) => Object.assign(new THREE.Mesh(merge(build()), clay), { castShadow: true, receiveShadow: true });

export class Furniture {
  on = true;
  energy = 1;
  kick = 0;

  constructor(spec) {
    this.spec = spec;
    this.layer = spec.layer;
    this.root = new THREE.Group();
    this.pos = this.root.position;
    this.body = solid(spec.build);
    this.root.add(this.body);
    if (spec.spinner) {
      this.spinner = solid(spec.spinner.build);
      this.spinner.position.set(...spec.spinner.at);
      this.body.add(this.spinner);
    }
  }

  moveTo([x, z, turn, scale]) {
    this.pos.set(x, 0, z);
    this.root.rotation.y = turn;
    this.root.scale.setScalar(scale);
    this.center = this.spec.height * scale;
    this.radius = this.spec.radius * scale;
  }

  tap() { this.on = !this.on; this.kick = 1; }

  update(dt, beat, calm) {
    this.energy += ((this.on && !calm ? 1 : 0) - this.energy) * Math.min(1, dt * 9);
    this.kick *= exp(-dt * 7);
    const m = this.spec.move(beat);
    const e = this.energy;
    const s = m.stretch * e - this.kick * 0.16;
    const w = 1 + (m.wide ?? -s * 0.5) * e;
    this.body.scale.set(w, 1 + s, w);
    this.body.rotation.z = m.tilt * e;
    this.body.position.y = m.hop * e;
    if (this.spinner) this.spinner.rotation.y -= this.spec.spinner.speed * e * dt;
  }
}
