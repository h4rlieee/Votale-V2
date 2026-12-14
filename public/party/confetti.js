import * as THREE from 'three';

const COLORS = ['#ffffff', '#ff3c55', '#f5b5bd', '#1c1417', '#ffffff', '#d8142f'];
const N = 180;

export class Confetti {
  constructor(scene) {
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5 }), N);
    this.mesh.frustumCulled = false;
    this.bits = Array.from({ length: N }, (_, i) => {
      this.mesh.setColorAt(i, new THREE.Color(COLORS[i % COLORS.length]));
      return { pos: new THREE.Vector3(0, -50, 0), vel: new THREE.Vector3(), turn: new THREE.Vector3(), life: 0 };
    });
    this.dummy = new THREE.Object3D();
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  burst(x, y, z) {
    this.mesh.visible = true;
    for (const b of this.bits) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 3.6;
      b.pos.set(x, y, z);
      b.vel.set(Math.cos(a) * r, 5 + Math.random() * 6, Math.sin(a) * r * 0.6);
      b.turn.set(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6);
      b.life = 4;
    }
  }

  update(dt, t) {
    if (!this.mesh.visible) return;
    let alive = false;
    this.bits.forEach((b, i) => {
      b.life -= dt;
      if (b.life > 0) alive = true;
      b.vel.y = Math.max(-1.7, b.vel.y - 12 * dt);
      b.vel.x *= 1 - dt * 1.4;
      b.vel.z *= 1 - dt * 1.4;
      if (b.pos.y > 0.02) b.pos.addScaledVector(b.vel, dt);
      this.dummy.position.copy(b.pos);
      this.dummy.rotation.set(b.turn.x * t, b.turn.y * t, b.turn.z * t);
      this.dummy.scale.setScalar(Math.min(1, Math.max(0, b.life)));
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.visible = alive;
  }
}
