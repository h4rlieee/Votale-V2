// Finds how far forward a body's surface is at any point on its face, so eyes and mouths sit on it instead of in it.
import * as THREE from 'three';

const N = 17, W = 0.5, UP = 0.38, DOWN = 0.42;

export function surfaceMap(geometry, faceY) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster();
  const z = new Float32Array(N * N).fill(NaN);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = -W + (2 * W * i) / (N - 1), y = faceY - DOWN + ((UP + DOWN) * j) / (N - 1);
    ray.set(new THREE.Vector3(x + 1e-4, y + 1e-4, 5), new THREE.Vector3(0, 0, -1));
    const hit = ray.intersectObject(mesh)[0];
    if (hit) z[j * N + i] = hit.point.z;
  }
  const edge = Math.min(...z.filter((v) => !Number.isNaN(v)));
  const at = (i, j) => { const v = z[j * N + i]; return Number.isNaN(v) ? edge : v; };
  return (x, y) => {
    const u = Math.min(N - 1.001, Math.max(0, ((x + W) / (2 * W)) * (N - 1)));
    const v = Math.min(N - 1.001, Math.max(0, ((y - faceY + DOWN) / (UP + DOWN)) * (N - 1)));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
}

// Move a flat face part onto the surface.
export function wrap(part, faceY, size, surface) {
  part.scale(size, size, size);
  const p = part.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) + faceY;
    p.setXYZ(i, x, y, p.getZ(i) + surface(x, y));
  }
  return part;
}
