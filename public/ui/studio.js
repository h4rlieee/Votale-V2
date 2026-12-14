// The small stage in the ticket form, where a visitor's own characters stand.
import * as THREE from 'three';
import { Cast } from '../party/cast.js';
import { seconds } from '../party/clock.js';

const SPACE = 1.5; // between characters, in scene units

export class Studio {
  active = 0;

  constructor(canvas, onPick) {
    this.canvas = canvas;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.cast = new Cast(this.renderer, { calm: this.calm });
    this.cast.key.position.set(-2.5, 5.5, 6.5);
    this.cast.key.intensity = 30;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.ShadowMaterial({ color: '#3a0410', opacity: 0.55 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.cast.scene.add(floor);

    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      const g = this.cast.at(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      if (!g) return;
      this.cast.jump(g);
      onPick(this.cast.guests.indexOf(g));
    });
    new ResizeObserver(() => this.#fit()).observe(canvas);
    new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.#wake(); }).observe(canvas);
    document.addEventListener('visibilitychange', () => this.#wake());
  }

  show(looks, active) {
    this.active = active;
    this.cast.set(looks, looks.map((_, i) => (i - (looks.length - 1) / 2) * SPACE));
    this.#fit();
  }

  #fit() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    const wide = (this.cast.guests.length - 1) * SPACE + 2.9;
    this.cast.frame(w, h, Math.min(h / 3.1, w / wide), h * 0.82);
    // Look slightly down, so the floor catches a shadow.
    const { camera } = this.cast;
    const far = camera.position.z;
    camera.position.y += far * 0.16;
    camera.rotation.x = -Math.atan(0.16);
    camera.updateMatrixWorld();
    if (this.calm) this.#draw();
  }

  #wake() { this.renderer.setAnimationLoop(this.seen && !document.hidden && !this.calm ? () => this.#draw() : null); }

  #draw() {
    const t = seconds();
    const dt = Math.min(0.1, t - (this.last ?? t));
    this.last = t;
    const { cast } = this;
    cast.update(this.calm ? 0.02 : dt, t, {
      energy: (g) => (cast.guests[this.active] === g ? 1 : 0.12),
      facing: () => 0,
    });
    this.renderer.render(cast.scene, cast.camera);
  }
}
