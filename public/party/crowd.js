// Who is on the floor and where they stand.
import * as THREE from 'three';
import { Guest } from './guest.js';
import { FLOOR } from './floor.js';

const SPREAD = { wide: [FLOOR.x - 1.5, FLOOR.z - 1.5], tall: [3.5, 3.5] }; // half-width and half-depth

// Spread n spots evenly over the dancefloor, the first few to either side of whoever stands at the front.
function spots(n, [rx, rz]) {
  return Array.from({ length: n }, (_, i) => {
    const r = Math.sqrt((i + 1) / Math.max(n + 1, 7));
    const a = i * 2.39996 + 0.3;
    return new THREE.Vector3(Math.cos(a) * r * rx, 0, Math.sin(a) * r * rz - 0.3);
  });
}

export class Crowd {
  guests = [];
  constructor(scene) { this.scene = scene; }

  fill(looks) {
    this.regulars = looks.map((look) => this.add(look, new THREE.Vector3()));
  }

  // Fit everyone onto the part of the floor this screen can show.
  arrange(shape, jump) {
    const n = this.regulars.length;
    const size = (n > 40 ? 0.74 : n > 18 ? 0.88 : 1) * (shape === 'tall' && n > 18 ? 0.86 : 1);
    spots(n, SPREAD[shape]).forEach((home, i) => {
      const g = this.regulars[i];
      g.home.copy(home);
      g.size = size;
      g.root.scale.setScalar(size);
      if (jump) g.pos.set(home.x, g.pos.y, home.z);
    });
  }

  add(look, home, size = 1) {
    const guest = new Guest(look, home, size);
    this.guests.push(guest);
    this.scene.add(guest.root);
    return guest;
  }

  remove(guest) {
    this.guests = this.guests.filter((g) => g !== guest);
    this.scene.remove(guest.root);
  }

  // Keep people out of each other and out of the furniture.
  separate(solid, dt) {
    const all = this.guests;
    for (let i = 0; i < all.length; i++) {
      const a = all[i];
      for (let j = i + 1; j < all.length; j++) this.#push(a, all[j], dt);
      if (!a.held) for (const s of solid) {
        const dx = a.pos.x - s.pos.x, dz = a.pos.z - s.pos.z, d = Math.hypot(dx, dz) || 0.01;
        const gap = s.radius * 0.8 + 0.4 * a.size - d;
        if (gap > 0 && a.pos.y < s.center * 1.8) { a.vel.x += (dx / d) * gap * 60 * dt; a.vel.z += (dz / d) * gap * 60 * dt; }
      }
    }
  }

  #push(a, b, dt) {
    const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
    const reach = 0.52 * (a.size + b.size);
    if (Math.abs(dx) > reach || Math.abs(dz) > reach || Math.abs(a.pos.y - b.pos.y) > 1.2) return;
    const d = Math.hypot(dx, dz) || 0.01;
    const gap = reach - d;
    if (gap <= 0) return;
    // Anyone walking back to their spot can squeeze past.
    const lost = a.away > 0.7 || b.away > 0.7;
    const hit = a.flying || b.flying ? 150 : lost ? 8 : 45;
    for (const [g, sign] of [[a, -1], [b, 1]]) if (!g.held) {
      g.vel.x += (dx / d) * gap * hit * dt * sign;
      g.vel.z += (dz / d) * gap * hit * dt * sign;
    }
  }
}
