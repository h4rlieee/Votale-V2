// The dancefloor: tiles that light up on the beat and ripple where people land.
import * as THREE from 'three';
import { box } from './geometry.js';

export const FLOOR = { x: 6.6, z: 4.7 }; // half-width and half-depth
const GAP = 1.1;

export class Floor {
  constructor(scene) {
    this.tiles = [];
    for (let x = -6; x <= 6; x++) for (let z = -4; z <= 4; z++) {
      if ((x * GAP / FLOOR.x) ** 2 + (z * GAP / FLOOR.z) ** 2 < 1.08) this.tiles.push({ x: x * GAP, z: z * GAP, odd: Math.abs(x + z) % 2, glow: 0, dip: 0, hue: 0 });
    }
    this.mesh = new THREE.InstancedMesh(box(GAP - 0.025, 0.3, GAP - 0.025, 0.03), new THREE.MeshPhysicalMaterial({ roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.2, envMapIntensity: 0.08 }), this.tiles.length);
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.2 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.3;
    ground.receiveShadow = true;
    scene.add(this.mesh, ground);
    this.lastBeat = -1;
    this.matrix = new THREE.Matrix4();
    this.color = new THREE.Color();
  }

  paint(theme) {
    this.base = theme.tiles.map((c) => new THREE.Color(c));
    this.hot = theme.glow.map((c) => new THREE.Color(c).multiplyScalar(theme.glowPower ?? 1));
  }

  ripple(x, z, force) {
    const hue = Math.floor(Math.random() * 3);
    for (const t of this.tiles) {
      const d = Math.hypot(t.x - x, t.z - z);
      if (d < 1 + force * 2.4) setTimeout(() => { t.glow = Math.max(t.glow, 1 - d * 0.22); t.dip = force * (1 - d * 0.25); t.hue = hue; }, d * 70);
    }
  }

  update(dt, beat, calm) {
    const now = Math.floor(beat);
    if (now !== this.lastBeat && !calm) {
      this.lastBeat = now;
      for (const t of this.tiles) if (Math.random() < 0.08) { t.glow = 1; t.hue = Math.floor(Math.random() * 3); }
    }
    this.tiles.forEach((t, i) => {
      t.glow *= Math.exp(-dt * 3.2);
      t.dip *= Math.exp(-dt * 6);
      this.matrix.makeTranslation(t.x, -0.15 - t.dip * 0.22, t.z);
      this.mesh.setMatrixAt(i, this.matrix);
      this.mesh.setColorAt(i, this.color.copy(this.base[t.odd]).lerp(this.hot[t.hue], t.glow * 0.85));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
  }
}
