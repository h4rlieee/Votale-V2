import * as THREE from 'three';

// Foil only looks like foil if there's a room to reflect, so this paints a small one out of the theme colours.
export function reflections(renderer, theme) {
  const room = new THREE.Scene();
  const add = (geo, color, power, at) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  add(new THREE.SphereGeometry(20, 24, 16), theme.room, 0.8, [0, 0, 0.01]);
  add(new THREE.PlaneGeometry(14, 5), '#ffffff', 5, [0, 11, 6]);
  add(new THREE.PlaneGeometry(3, 12), '#ffffff', 4, [-12, 3, 5]);
  add(new THREE.PlaneGeometry(3, 12), theme.rim, 4, [12, 2, 3]);
  // Dark strips give the foil its crisp edges.
  add(new THREE.PlaneGeometry(2.5, 16), theme.shade, 0.5, [-7, 2, 11]);
  add(new THREE.PlaneGeometry(22, 6), theme.shade, 0.6, [0, -9, 7]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const { texture } = pmrem.fromScene(room, 0.02);
  pmrem.dispose();
  return texture;
}

export class Lighting {
  constructor(scene, renderer) {
    Object.assign(this, { scene, renderer });
    this.sky = new THREE.HemisphereLight('#ffffff', '#ffffff', 1.05);
    this.sun = new THREE.DirectionalLight('#ffffff', 2.05);
    this.sun.position.set(-5, 13, 9);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -9, near: 1, far: 34 });
    this.sun.shadow.radius = 5;
    this.sun.shadow.normalBias = 0.03;
    this.rim = new THREE.DirectionalLight('#ffffff', 0.8);
    this.rim.position.set(8, 5, -7);
    scene.add(this.sky, this.sun, this.rim);
  }

  paint(theme) {
    this.sky.groundColor.set(theme.bg);
    this.sun.color.set(theme.sun);
    this.rim.color.set(theme.rim);
    this.scene.environment?.dispose();
    this.scene.environment = reflections(this.renderer, theme);
  }
}
