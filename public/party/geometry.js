// Helpers for building everything out of simple coloured shapes, merged so each thing draws in one go.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const matrix = new THREE.Matrix4();
const euler = new THREE.Euler();
const quat = new THREE.Quaternion();

// place(shape, '#hex', [x,y,z], [rx,ry,rz], scale or [sx,sy,sz])
export function place(geo, color, at = [0, 0, 0], turn = [0, 0, 0], size = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  const s = Array.isArray(size) ? size : [size, size, size];
  g.applyMatrix4(matrix.compose(new THREE.Vector3(...at), quat.setFromEuler(euler.set(...turn)), new THREE.Vector3(...s)));
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const data = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) data.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return g;
}
export const merge = (parts) => mergeGeometries(parts);

export const ball = (r, detail = 20) => new THREE.SphereGeometry(r, detail, Math.ceil(detail * 0.7));
export const box = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 5, r);
export const pill = (r, length) => new THREE.CapsuleGeometry(r, length, r > 0.2 ? 16 : 6, r > 0.2 ? 48 : 18);
export const tin = (top, bottom, h, sides = 40) => new THREE.CylinderGeometry(top, bottom, h, sides);
export const ring = (r, thick, arc = Math.PI * 2) => new THREE.TorusGeometry(r, thick, 12, 36, arc);

// Spin a side profile into a solid. Points are [radius, height], rounded through a curve unless told not to.
export function spun(points, smooth = true) {
  const p = points.map(([x, y]) => new THREE.Vector2(x, y));
  const line = smooth ? new THREE.SplineCurve(p).getPoints(28).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y)) : p;
  return new THREE.LatheGeometry(line, 48);
}
