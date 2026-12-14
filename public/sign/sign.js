// The lit sign at the top of the event page, with the line-up standing in front of it.
// Move the pointer, or drag a finger, to move the light. Whoever it lands on dances.
import * as THREE from 'three';
import { VERTEX, FRAGMENT } from './wall.frag.js';
import { drawLetters, fontReady } from './lettering.js';
import { Cast } from '../party/cast.js';
import { seconds } from '../party/clock.js';

const HEIGHT = 2.15; // how tall a character with a hat is, in scene units
const outline = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });

export class Sign {
  on = true;
  power = 0;
  touched = -1e9;

  // `space` returns { top, bottom, side }: the room to leave around the letters and the line-up.
  static async open(canvas, options) {
    await fontReady();
    return new Sign(canvas, options);
  }

  constructor(canvas, { name, edition, looks, space }) {
    Object.assign(this, { canvas, name, edition, looks, space });
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.autoClear = false;
    this.renderer.setClearColor('#000000', 1);
    this.cast = new Cast(this.renderer, { calm: this.calm });
    this.letters = document.createElement('canvas');
    this.people = new THREE.WebGLRenderTarget(4, 4, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.look = { letters: { value: null }, people: { value: this.people.texture }, size: { value: new THREE.Vector2() }, light: { value: new THREE.Vector2() }, power: { value: 0 } };
    const corners = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.wall = new THREE.Mesh(corners, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: this.look, depthTest: false, depthWrite: false }));
    this.wall.frustumCulled = false;
    this.room = new THREE.Scene().add(this.wall);
    this.still = new THREE.Camera();

    canvas.addEventListener('pointermove', (e) => this.#follow(e));
    canvas.addEventListener('pointerdown', (e) => {
      const [x, y] = this.#follow(e);
      this.cast.jump(this.cast.at(x * 2 - 1, 1 - y * 2));
    });
    new ResizeObserver(() => this.#fit()).observe(canvas);
    this.#fit();
    // Only draw while the sign is on screen.
    new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.#wake(); }).observe(canvas);
    document.addEventListener('visibilitychange', () => this.#wake());
  }

  toggle() {
    this.on = !this.on;
    if (this.calm) this.#draw();
    return this.on;
  }

  #follow(e) {
    const r = this.canvas.getBoundingClientRect();
    this.aim = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    this.touched = performance.now();
    if (this.calm) this.#draw();
    return this.aim;
  }

  #fit() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt(2.6e6 / (w * h))); // cap the work on big screens
    const { top, bottom, side } = this.space();

    // Characters take the lower part, the letters what's left above them.
    const tall = Math.min((h - top - bottom) * 0.42, w * 0.36, 300);
    const unit = tall / HEIGHT;
    const room = w - side * 2;
    const n = Math.max(3, Math.min(this.looks.length, Math.floor(room / (unit * 1.75))));
    const gap = Math.min((room - unit * 1.2) / (n - 1), unit * 2.7);
    this.unit = unit;
    this.cast.frame(w, h, unit, h - bottom);
    this.cast.set(this.looks.slice(0, n), Array.from({ length: n }, (_, i) => ((i - (n - 1) / 2) * gap) / unit));

    drawLetters(this.letters, { w, h, scale, name: this.name, edition: this.edition, top, bottom: bottom + tall * 0.86, side });
    this.renderer.setPixelRatio(scale);
    this.renderer.setSize(w, h, false);
    this.renderer.getDrawingBufferSize(this.look.size.value);
    this.people.setSize(Math.ceil((w * scale) / 2), Math.ceil((h * scale) / 2));
    this.look.letters.value?.dispose();
    this.look.letters.value = Object.assign(new THREE.CanvasTexture(this.letters), { flipY: false, minFilter: THREE.LinearMipmapLinearFilter });
    this.floor = h - bottom;
    this.#draw();
  }

  #wake() {
    this.renderer.setAnimationLoop(this.seen && !document.hidden && !this.calm ? () => this.#draw() : null);
  }

  #draw() {
    const t = performance.now();
    const dt = Math.min(0.1, (t - (this.last ?? t)) / 1000);
    this.last = t;
    // Left alone, the light swings slowly by itself.
    const busy = t - this.touched < 4000;
    const idle = [0.5 + 0.36 * Math.sin(t / 3400), 0.3 + 0.14 * Math.sin(t / 2300 + 1)];
    const goal = this.calm ? this.aim ?? [0.3, 0.24] : busy ? this.aim : idle;
    const ease = this.calm ? 1 : 1 - Math.exp(-dt * (busy ? 9 : 1.6));
    this.light = this.light ? this.light.map((v, i) => v + (goal[i] - v) * ease) : goal;
    this.power += ((this.on ? 1 : 0.06) - this.power) * (this.calm ? 1 : 1 - Math.exp(-dt * 7));

    const { cast, renderer, look, unit, canvas: { clientWidth: w, clientHeight: h } } = this;
    const x = (this.light[0] * w - w / 2) / unit;
    cast.key.position.set(x, Math.max(1.2, (this.floor - this.light[1] * h) / unit), 5.5);
    cast.key.target.position.x = x * 0.5;
    cast.key.intensity = 24 * this.power;
    cast.update(dt, seconds(), {
      energy: (g) => (this.on ? Math.max(0, 1 - Math.max(0, Math.abs(g.home.x - x) - 0.8) / 1.6) : 0),
      facing: (g) => Math.max(-0.6, Math.min(0.6, (x - g.pos.x) * 0.16)),
    });
    look.light.value.set(this.light[0], this.light[1]).multiply(look.size.value);
    look.power.value = this.power;

    // 1. outlines, so the wall knows where to put shadows  2. the wall  3. the characters
    renderer.shadowMap.autoUpdate = false;
    cast.scene.overrideMaterial = outline;
    renderer.setRenderTarget(this.people);
    renderer.clear();
    renderer.render(cast.scene, cast.camera);
    renderer.setRenderTarget(null);
    cast.scene.overrideMaterial = null;
    renderer.shadowMap.autoUpdate = true;
    renderer.clear();
    renderer.render(this.room, this.still);
    renderer.render(cast.scene, cast.camera);
  }
}
