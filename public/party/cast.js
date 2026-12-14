// A row of characters under one movable light. Used in front of the sign and in the ticket form.
import * as THREE from 'three';
import { Guest } from './guest.js';
import { reflections } from './lighting.js';
import { beat } from './clock.js';

const STUDIO = { room: '#8f8583', rim: '#ffd9dd', shade: '#1c070b' };
const FOV = 12; // a long lens keeps everyone in proportion

export class Cast {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FOV, 1, 1, 400);
  guests = [];

  constructor(renderer, { calm = false } = {}) {
    this.calm = calm;
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.NeutralToneMapping;
    this.scene.environment = reflections(renderer, STUDIO);
    this.key = new THREE.SpotLight('#fff3ee', 22, 0, 1.25, 1, 1);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.radius = 4;
    this.key.shadow.normalBias = 0.05;
    this.key.shadow.bias = -0.002;
    Object.assign(this.key.shadow.camera, { near: 1, far: 40 });
    this.key.target.position.set(0, 1, 0);
    const rim = new THREE.DirectionalLight('#ff8c9a', 1.1);
    rim.position.set(5, 5, -6);
    this.scene.add(this.key, this.key.target, rim, new THREE.HemisphereLight('#ffe9e6', '#8a1023', 0.75));
  }

  // Show these looks at these positions. Anyone whose look changed gives a little bounce.
  set(looks, xs) {
    while (this.guests.length > looks.length) this.scene.remove(this.guests.pop().root);
    looks.forEach((look, i) => {
      let g = this.guests[i];
      if (!g) {
        g = this.guests[i] = new Guest(look, new THREE.Vector3(xs[i], 0, 0));
        this.scene.add(g.root);
      } else if (Object.keys(look).some((k) => look[k] !== g.look[k])) {
        g.setLook({ ...look });
        g.pop();
      }
      g.home.x = xs[i];
      if (this.calm) g.pos.x = xs[i];
    });
  }

  jump(g) { if (!this.calm && g) { g.vel.y = 4.2; g.pos.y = 0.07; } }

  // Who is at this spot? x and y run from -1 to 1 across the canvas.
  at(x, y) {
    const p = new THREE.Vector3();
    return this.guests.find((g) => {
      const [left, low] = p.set(g.pos.x - 0.6, g.pos.y, 0).project(this.camera).toArray();
      const [right, high] = p.set(g.pos.x + 0.6, g.pos.y + 2.1, 0).project(this.camera).toArray();
      return x > left && x < right && y > low && y < high;
    });
  }

  // Straight-on view where one unit is `unit` pixels and feet stand `floor` pixels from the top.
  frame(w, h, unit, floor) {
    const tall = h / unit;
    this.camera.aspect = w / h;
    this.camera.position.set(0, (floor - h / 2) / unit, tall / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    this.camera.rotation.set(0, 0, 0);
    this.camera.updateProjectionMatrix();
  }

  // `energy(guest)` says how much each one dances, `facing(guest)` which way they look.
  update(dt, t, { energy, facing }) {
    const steps = Math.max(1, Math.ceil(dt / 0.02));
    const b = beat(t);
    for (const g of this.guests) {
      g.energy += (energy(g) - g.energy) * Math.min(1, dt * 5);
      g.facing = facing(g);
      for (let i = 0; i < steps; i++) g.update(dt / steps, t, b, this.calm, () => {});
    }
  }
}
