// Still pictures of guests, for buttons, tickets and the door. One hidden renderer does them all.
import * as THREE from 'three';
import { buildFigure, pose } from './guest.js';

let studio;
function setUp() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight('#ffffff', 2.8);
  sun.position.set(-3, 6, 7);
  scene.add(new THREE.HemisphereLight('#ffffff', '#d9c8d8', 2.1), sun);
  return { renderer, scene, camera: new THREE.PerspectiveCamera(20, 1, 1, 30), cache: new Map() };
}

// `crop` picks the framing: whole guest, or just the head.
export function portrait(look, { size = 220, crop = 'all' } = {}) {
  studio ??= setUp();
  const key = `${Object.values(look).join()}${size}${crop}`;
  if (studio.cache.has(key)) return studio.cache.get(key);
  const { renderer, scene, camera } = studio;
  renderer.setSize(size, size, false);
  const fig = buildFigure(look);
  const up = look.dance === 3 ? 2.6 : 0.7;
  pose(fig, { armL: up, armR: up, legL: 0, legR: 0, turn: -0.22, tilt: 0, x: 0, y: 0 });
  scene.add(fig);
  const [y, dist] = crop === 'head' ? [1.5, 4.9] : [1.17, 7.5];
  camera.position.set(0, y + 0.5, dist);
  camera.lookAt(0, y, 0);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL();
  scene.remove(fig);
  studio.cache.set(key, url);
  return url;
}
