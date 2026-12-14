// Puts the room together and runs it. Pages talk to this and nothing else in this folder.
import * as THREE from 'three';
import { beat, seconds } from './clock.js';
import { THEMES, currentTheme, nextTheme, paintPage } from './themes.js';
import { Lighting } from './lighting.js';
import { Camera, SHOTS } from './camera.js';
import { Floor } from './floor.js';
import { Balloons } from './balloons.js';
import { Furniture, BAND } from './furniture.js';
import { Crowd } from './crowd.js';
import { Confetti } from './confetti.js';
import { Input } from './input.js';
import { Music } from './music.js';

// Furniture spots for wide and tall screens: [x, z, turn, scale], in the order of BAND.
const PLACES = {
  wide: [[-6.1, -1.6, 0.4, 1], [-3.9, -3.6, 0.2, 1], [4.2, -3.4, -0.15, 1.1], [6, -1.3, -0.3, 0.95], [1.7, -4.4, 0, 1.05]],
  tall: [[-3.1, -2.6, 0.35, 0.9], [-1.3, -3.9, 0.12, 0.9], [2.3, -2.3, -0.3, 0.75], [3.5, -3.6, -0.2, 0.7], [0.8, -4.4, 0, 0.9]],
};
const FRONT = 3.5; // where new guests stand

export class Party {
  music = new Music();
  stars = []; // the guests this visitor is making or has bought

  constructor(canvas, { looks = [], bottom = () => 0, onLayer } = {}) {
    Object.assign(this, { canvas, bottom, onLayer });
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.scene = new THREE.Scene();
    this.lighting = new Lighting(this.scene, this.renderer);
    this.camera = new Camera();
    this.floor = new Floor(this.scene);
    this.balloons = new Balloons(this.scene);
    this.balloons.all.forEach((b) => { b.floats = true; });
    this.confetti = new Confetti(this.scene);
    this.crowd = new Crowd(this.scene);
    this.crowd.fill(looks);
    this.band = BAND.map((spec) => new Furniture(spec));
    this.band.forEach((f) => this.scene.add(f.root));
    this.input = new Input(canvas, this.camera, {
      things: () => [...this.crowd.guests, ...this.band, ...this.balloons.all],
      onTap: (thing) => this.#tap(thing),
    });
    this.shot = 'room';
    this.setTheme(currentTheme());
    new ResizeObserver(() => this.#fit()).observe(canvas.parentElement);
    this.#fit(true);
    if (!this.calm) {
      this.balloons.release();
      this.crowd.guests.forEach((g, i) => { g.pos.y = 5 + (i % 9) * 1.3; });
    }
    document.addEventListener('visibilitychange', () => this.#hush());
    this.last = seconds();
    this.renderer.setAnimationLoop(() => this.#tick());
  }

  setTheme(name) {
    const theme = THEMES[name];
    paintPage(name);
    for (const part of [this.lighting, this.floor, this.balloons]) part.paint(theme);
  }
  flipLights() { this.setTheme(nextTheme()); }

  async toggleSound() {
    if (this.music.on) this.music.stop();
    else await this.music.start();
    return this.music.on;
  }

  toggleLayer(layer) {
    const f = this.band.find((x) => x.layer === layer);
    f.tap();
    this.music.setLayer(layer, f.on);
    this.onLayer?.(layer, f.on);
  }

  // Stand these looks at the front of the floor. Existing ones keep dancing; changed ones pop.
  setStars(looks, { waiting = false } = {}) {
    while (this.stars.length > looks.length) this.crowd.remove(this.stars.pop());
    looks.forEach((look, i) => {
      const home = new THREE.Vector3((i - (looks.length - 1) / 2) * 1.45, 0, FRONT);
      let star = this.stars[i];
      if (!star) {
        star = this.stars[i] = this.crowd.add(look, home);
        if (!this.calm) star.pos.y = 3;
      } else if (Object.keys(look).some((k) => look[k] !== star.look[k])) {
        star.setLook({ ...look });
        star.pop();
      }
      star.home.copy(home);
      star.waiting = waiting;
    });
    this.#aim();
  }

  // 'room' shows everything; 'stars' moves in on the guests at the front.
  look(shot, focus = null) {
    this.shot = shot;
    this.focus = focus;
    this.#aim();
  }

  celebrate() {
    if (this.calm) return;
    this.confetti.burst(0, 1.2, FRONT);
    this.stars.forEach((s) => { s.vel.y = 7; s.pos.y = 0.1; });
  }

  #tap(thing) {
    if (thing.layer) return this.toggleLayer(thing.layer);
    if (thing.floats) { thing.vel.y += 5; thing.spinV += 14; this.music.boing(0.9); return; }
    thing.vel.y = 8;
    thing.pos.y = 0.1;
    this.music.boing(0.6);
  }

  #hush() {
    if (document.hidden && this.music.on) { this.music.stop(); this.resume = true; }
    else if (!document.hidden && this.resume) { this.resume = false; this.music.start(); }
  }

  #fit(jump) {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.resize(w, h, this.shot === 'room' ? this.bottom() : 0);
    const shape = w / (h - this.camera.bottom) < 1.05 ? 'tall' : 'wide';
    if (shape !== this.shape) {
      this.shape = shape;
      this.balloons.arrange(shape, jump && this.calm);
      this.crowd.arrange(shape, jump);
      this.band.forEach((f, i) => f.moveTo(PLACES[shape][i]));
    }
    this.#aim(jump);
  }

  #aim(jump) {
    if (!this.camera.w) return;
    if (this.shot === 'room') return this.camera.frame(SHOTS[this.shape], null, jump);
    const n = this.focus === null ? this.stars.length : 1;
    const x = this.focus === null ? 0 : this.stars[this.focus]?.home.x ?? 0;
    this.camera.frame({ ...SHOTS.close, w: SHOTS.close.w + (n - 1) * 1.5 }, new THREE.Vector3(x, 0, FRONT), jump);
  }

  #tick() {
    const t = seconds();
    const gap = Math.min(0.3, t - this.last);
    this.last = t;
    // Small fixed-size steps, so a slow phone drops frames instead of playing in slow motion.
    const steps = Math.max(1, Math.ceil(gap / 0.02));
    for (let i = 1; i <= steps; i++) this.#step(gap / steps, t - gap + (gap * i) / steps);
    this.floor.update(gap, beat(t), this.calm);
    this.confetti.update(gap, t);
    this.camera.update(this.calm ? 1 : gap, this.calm ? { x: 0, y: 0 } : this.input.pointer);
    this.renderer.render(this.scene, this.camera.view);
  }

  #step(dt, t) {
    const b = beat(t);
    this.input.update(dt);
    const face = this.input.pointer.x * 0.5;
    this.crowd.separate(this.shape === 'tall' ? [] : this.band, dt);
    for (const g of this.crowd.guests) {
      g.facing = face;
      g.update(dt, t, b, this.calm, (who, force) => { this.floor.ripple(who.pos.x, who.pos.z, force); this.music.boing(force); });
    }
    this.band.forEach((f) => f.update(dt, b, this.calm));
    this.balloons.bump(this.crowd.guests);
    this.balloons.update(dt, t, b, this.calm);
  }
}
