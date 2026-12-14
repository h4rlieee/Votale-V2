// Frames the right part of the party in whatever space the page leaves free.
import * as THREE from 'three';

// Each shot: how much must fit (w × h, in metres), where its middle is, and how high the camera sits.
export const SHOTS = {
  wide: { w: 16.8, h: 11, mid: [0.25, 3.1, 0], lift: 0.17 },
  tall: { w: 8.4, h: 13, mid: [0.1, 4.6, 0], lift: 0.17 },
  close: { w: 3.2, h: 3.8, mid: [0, 1.4, 0], lift: 0.1 },
};

export class Camera {
  constructor() {
    this.view = new THREE.PerspectiveCamera(26, 1, 0.5, 90);
    this.at = new THREE.Vector3(0, 3, 0);
    this.dist = 30;
    this.lift = 0.17;
    this.sway = new THREE.Vector2();
    this.goal = null;
  }

  resize(w, h, bottom) {
    Object.assign(this, { w, h, bottom });
    this.view.aspect = w / h;
    // Text sits over the bottom of the stage, so slide the picture up by half of it.
    this.view.setViewOffset(w, h, 0, bottom / 2, w, h);
    this.view.updateProjectionMatrix();
  }

  frame(shot, center, jump) {
    const free = Math.max(0.2, (this.h - this.bottom) / this.h);
    const tan = Math.tan((this.view.fov * Math.PI) / 360);
    const dist = Math.max(shot.h / (2 * tan * free), shot.w / (2 * tan * this.view.aspect));
    const at = new THREE.Vector3(...shot.mid);
    if (center) at.add(center);
    this.goal = { at, dist, lift: shot.lift };
    if (jump) { this.at.copy(at); this.dist = dist; this.lift = shot.lift; }
  }

  update(dt, pointer) {
    const k = 1 - Math.exp(-dt * 4.5);
    this.at.lerp(this.goal.at, k);
    this.dist += (this.goal.dist - this.dist) * k;
    this.lift += (this.goal.lift - this.lift) * k;
    this.sway.x += (pointer.x * 0.07 - this.sway.x) * k * 0.6;
    this.sway.y += (pointer.y * 0.03 - this.sway.y) * k * 0.6;
    const up = this.lift + this.sway.y;
    this.view.position.set(this.at.x + Math.sin(this.sway.x) * this.dist, this.at.y + Math.sin(up) * this.dist, this.at.z + Math.cos(up) * this.dist);
    this.view.lookAt(this.at);
  }
}
