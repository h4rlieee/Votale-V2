// VOTALE in foil balloons. They float on springs, so you can bat and fling them and they drift home.
import * as THREE from 'three';
import { merge, place, pill, ball } from './geometry.js';

const R = 0.37;
const stroke = ([x1, y1], [x2, y2], r = R) => {
  const len = Math.hypot(x2 - x1, y2 - y1);
  return place(pill(r, len), '#ffffff', [(x1 + x2) / 2, (y1 + y2) / 2, 0], [0, 0, Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2]);
};
const bend = (points, closed, r = R) => {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), closed);
  const tube = place(new THREE.TubeGeometry(curve, 64, r, 20, closed), '#ffffff');
  return closed ? [tube] : [tube, ...[points[0], points.at(-1)].map(([x, y]) => place(ball(r, 24), '#ffffff', [x, y, 0]))];
};
const oval = Array.from({ length: 12 }, (_, i) => [0.6 * Math.cos((i / 6) * Math.PI), 0.88 * Math.sin((i / 6) * Math.PI)]);

const LETTERS = {
  V: () => [stroke([-0.66, 0.95], [0, -0.9]), stroke([0.66, 0.95], [0, -0.9])],
  O: () => bend(oval, true),
  T: () => [stroke([-0.7, 0.92], [0.7, 0.92]), stroke([0, 0.9], [0, -0.92])],
  A: () => [stroke([-0.7, -0.92], [0, 0.9]), stroke([0.7, -0.92], [0, 0.9]), stroke([-0.35, -0.36], [0.35, -0.36], 0.25)],
  L: () => [stroke([-0.48, 0.95], [-0.48, -0.9]), stroke([-0.48, -0.9], [0.55, -0.9])],
  E: () => [stroke([-0.5, 0.9], [-0.5, -0.9]), stroke([-0.5, 0.92], [0.55, 0.92]), stroke([-0.5, 0], [0.4, 0], 0.32), stroke([-0.5, -0.92], [0.55, -0.92])],
  2: () => [...bend([[-0.52, 0.5], [-0.2, 0.95], [0.35, 0.9], [0.52, 0.42], [0.1, -0.2], [-0.5, -0.9]], false), stroke([-0.5, -0.92], [0.56, -0.92])],
};

// Where each balloon floats, for wide and tall screens: [letter, x, y, size, second colour?]
const spread = (word, y, gap, size) => [...word].map((c, i) => [c, (i - (word.length - 1) / 2) * gap, y, size]);
export const LAYOUT = {
  wide: [...spread('VOTALE', 5.75, 2.2, 1.08), ['V', 6.5, 3.7, 0.5, true], ['2', 7.5, 3.9, 0.5, true]],
  tall: [...spread('VOT', 8.15, 2.15, 1.02), ...spread('ALE', 5.15, 2.15, 1.02), ['V', 2.85, 3.45, 0.42, true], ['2', 3.65, 3.65, 0.42, true]],
};

class Balloon {
  constructor(char, material, stringMaterial) {
    this.root = new THREE.Group();
    const foil = new THREE.Mesh(merge(LETTERS[char]()), material);
    foil.scale.z = 0.82;
    foil.castShadow = true;
    const curl = new THREE.CatmullRomCurve3(Array.from({ length: 7 }, (_, i) => new THREE.Vector3(Math.sin(i * 1.5) * 0.09, -1.2 - i * 0.22, Math.cos(i * 1.5) * 0.06)));
    this.string = new THREE.Mesh(new THREE.TubeGeometry(curl, 24, 0.014, 5), stringMaterial);
    this.root.add(foil, this.string);
    this.pos = this.root.position;
    this.vel = new THREE.Vector3();
    this.home = new THREE.Vector3();
    this.spin = 0;
    this.spinV = 0;
    this.phase = Math.random() * 6;
    this.center = 0;
    this.held = false;
  }

  update(dt, t, beat, calm) {
    if (!this.held) {
      const sway = calm ? 0 : 1;
      const ty = this.home.y + sway * (0.13 * Math.sin(t * 0.9 + this.phase) + 0.07 * Math.abs(Math.sin(Math.PI * beat)));
      const tx = this.home.x + sway * 0.06 * Math.sin(t * 0.7 + this.phase * 2);
      this.vel.x += ((tx - this.pos.x) * 11 - this.vel.x * 2.1) * dt;
      this.vel.y += ((ty - this.pos.y) * 11 - this.vel.y * 2.1) * dt;
      this.vel.z += ((this.home.z - this.pos.z) * 11 - this.vel.z * 2.1) * dt;
      this.pos.addScaledVector(this.vel, dt);
    }
    this.spinV += (-this.spin * 14 - this.spinV * 1.8 + this.vel.x * 2) * dt;
    this.spin += this.spinV * dt;
    this.root.rotation.set(THREE.MathUtils.clamp(this.vel.y * 0.04, -0.4, 0.4), THREE.MathUtils.clamp(this.spin, -1.4, 1.4) + 0.1 * Math.sin(t * 0.6 + this.phase), THREE.MathUtils.clamp(-this.vel.x * 0.06, -0.6, 0.6));
    this.string.rotation.z = THREE.MathUtils.clamp(this.vel.x * 0.1, -0.7, 0.7);
  }
}

export class Balloons {
  constructor(scene) {
    const foil = () => new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 0.12, clearcoat: 0.6, clearcoatRoughness: 0.1, envMapIntensity: 1.15 });
    this.foil = foil();
    this.foil2 = foil();
    this.string = new THREE.MeshStandardMaterial({ roughness: 0.6 });
    this.all = LAYOUT.wide.map(([c, , , , second]) => new Balloon(c, second ? this.foil2 : this.foil, this.string));
    this.all.forEach((b) => scene.add(b.root));
  }

  paint(theme) {
    this.foil.color.set(theme.foil);
    this.foil2.color.set(theme.foil2);
    this.string.color.set(theme.ink);
  }

  arrange(shape, jump) {
    LAYOUT[shape].forEach(([, x, y, size], i) => {
      const b = this.all[i];
      b.home.set(x, y, 0.2);
      b.root.scale.setScalar(size);
      b.radius = 1.15 * size;
      if (jump) b.pos.copy(b.home);
    });
  }

  // Start under the floor and float up into place.
  release() { this.all.forEach((b, i) => { b.pos.set(b.home.x * 0.5, -4 - i * 0.8, b.home.z); }); }

  // Thrown guests knock the balloons, and lose a bit of speed doing it.
  bump(guests) {
    for (const g of guests) {
      if (!g.thrown || !g.flying || g.pos.y < 1.5) continue;
      for (const b of this.all) {
        const dx = b.pos.x - g.pos.x, dy = b.pos.y - (g.pos.y + g.center), d = Math.hypot(dx, dy) || 0.01;
        if (d > b.radius + 0.5 || b.held) continue;
        b.vel.x += (dx / d) * 0.9 + g.vel.x * 0.06;
        b.vel.y += (dy / d) * 0.9 + g.vel.y * 0.06;
        b.spinV += g.vel.x * 0.12;
        if (!g.held) g.vel.multiplyScalar(0.96);
      }
    }
  }

  update(dt, t, beat, calm) {
    for (const b of this.all) b.update(dt, t, beat, calm);
    for (let i = 0; i < this.all.length; i++) for (let j = i + 1; j < this.all.length; j++) {
      const a = this.all[i], b = this.all[j];
      const dx = b.pos.x - a.pos.x, dy = b.pos.y - a.pos.y, d = Math.hypot(dx, dy) || 1;
      const overlap = (a.radius + b.radius) * 0.8 - d;
      if (overlap > 0) {
        const push = overlap * 26 * dt;
        a.vel.x -= (dx / d) * push; a.vel.y -= (dy / d) * push;
        b.vel.x += (dx / d) * push; b.vel.y += (dy / d) * push;
      }
    }
  }
}
