// Pointing, grabbing and throwing. Works out what is under the pointer and moves it.
import * as THREE from 'three';

export class Input {
  pointer = new THREE.Vector2(); // -1..1 across the stage
  hover = null;
  grab = null;

  constructor(canvas, camera, { things, onTap, onGrab }) {
    Object.assign(this, { canvas, camera, things, onTap, onGrab });
    this.ray = new THREE.Raycaster();
    this.plane = new THREE.Plane();
    canvas.addEventListener('pointermove', (e) => this.#move(e));
    canvas.addEventListener('pointerdown', (e) => this.#down(e));
    for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => this.#up());
    canvas.addEventListener('pointerleave', () => { this.hover = null; this.pointer.set(0, 0); });
    // On a phone, dragging a guest must not scroll the page; dragging empty floor should.
    canvas.addEventListener('touchstart', (e) => {
      this.#aim(e.touches[0]);
      if (this.#pick()) e.preventDefault();
    }, { passive: false });
  }

  #aim({ clientX, clientY }) {
    const r = this.canvas.getBoundingClientRect();
    this.pointer.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.pointer, this.camera.view);
  }

  #pick() {
    let best = null, near = Infinity;
    const c = new THREE.Vector3();
    for (const thing of this.things()) {
      c.copy(thing.pos);
      c.y += thing.center * (thing.size ?? 1);
      const along = c.clone().sub(this.ray.ray.origin).dot(this.ray.ray.direction);
      if (this.ray.ray.distanceToPoint(c) < thing.radius * (thing.size ?? 1) && along < near) { near = along; best = thing; }
    }
    return best;
  }

  #down(e) {
    this.#aim(e);
    const thing = this.#pick();
    if (!thing) return;
    this.canvas.setPointerCapture(e.pointerId);
    const point = thing.pos.clone();
    this.plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), point);
    const hit = this.ray.ray.intersectPlane(this.plane, new THREE.Vector3()) ?? point;
    this.grab = { thing, offset: point.sub(hit), from: [e.clientX, e.clientY], moved: false, target: thing.pos.clone() };
  }

  #move(e) {
    this.#aim(e);
    if (!this.grab) {
      const was = this.hover;
      this.hover = this.#pick();
      if (this.hover !== was) this.canvas.style.cursor = this.hover ? (this.hover.vel ? 'grab' : 'pointer') : '';
      this.brush = [e.movementX, e.movementY];
      return;
    }
    const g = this.grab;
    if (!g.moved && Math.hypot(e.clientX - g.from[0], e.clientY - g.from[1]) > 6 && g.thing.vel) {
      g.moved = true;
      g.thing.held = true;
      g.thing.thrown = true;
      this.canvas.style.cursor = 'grabbing';
      this.onGrab?.(g.thing);
    }
    const hit = this.ray.ray.intersectPlane(this.plane, new THREE.Vector3());
    if (hit) g.target.copy(hit.add(g.offset));
  }

  #up() {
    const g = this.grab;
    if (!g) return;
    this.grab = null;
    this.canvas.style.cursor = '';
    g.thing.held = false;
    if (g.moved) g.thing.vel.clampLength(0, 20);
    else this.onTap(g.thing);
  }

  update(dt) {
    const g = this.grab;
    if (g?.moved) {
      const { pos, vel } = g.thing;
      const before = pos.clone();
      pos.lerp(g.target, 1 - Math.exp(-dt * 22));
      pos.y = Math.max(g.thing.floats ? -10 : 0.05, pos.y);
      vel.lerp(pos.clone().sub(before).divideScalar(Math.max(dt, 0.001)), 0.35);
    }
    // Brushing past a balloon nudges it.
    if (this.brush && this.hover?.spinV !== undefined) {
      this.hover.vel.x += this.brush[0] * 0.06;
      this.hover.vel.y -= this.brush[1] * 0.06;
      this.hover.spinV += this.brush[0] * 0.1;
    }
    this.brush = null;
  }
}
