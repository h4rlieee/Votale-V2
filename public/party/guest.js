// One partygoer: a body built from a look, plus just enough physics to be thrown around.
import * as THREE from 'three';
import { COLORS } from './looks.js';
import { BODY, FACE, HAT, headphones, featureColor, limb } from './guest-parts.js';
import { DANCE, FLAIL, WAIT, mix } from './dances.js';
import { place, merge } from './geometry.js';
import { surfaceMap, wrap } from './surface.js';

export const clay = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.58, clearcoat: 0.2, clearcoatRoughness: 0.4, envMapIntensity: 0.3, side: THREE.DoubleSide });

const cache = new Map();
const cached = (key, make) => cache.get(key) ?? cache.set(key, merge(make())).get(key);

const surfaces = new Map();
function surfaceFor(body) {
  if (!surfaces.has(body)) surfaces.set(body, surfaceMap(merge(BODY[body].shape().map(([s, at]) => place(s, '#fff', at))), BODY[body].face[0]));
  return surfaces.get(body);
}

function torso(look) {
  const b = BODY[look.body];
  const color = COLORS[look.color].hex;
  const ink = featureColor(look.color);
  const parts = b.shape().map(([shape, at]) => place(shape, color, at));
  const face = FACE[look.face](ink);
  parts.push(...face.map((g) => wrap(g, ...b.face, surfaceFor(look.body))));
  if (look.hat === 3) parts.push(...headphones(b));
  else if (HAT[look.hat]) parts.push(...HAT[look.hat]().map((g) => g.scale(b.hat, b.hat, b.hat).translate(0, b.top - b.sink, 0)));
  return parts;
}

// The still figure, used by the party and by the ticket portraits.
export function buildFigure(look) {
  const b = BODY[look.body];
  const color = COLORS[look.color].hex;
  const mesh = (key, make) => {
    const m = new THREE.Mesh(cached(key, make), clay);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  const fig = new THREE.Group();
  const body = mesh(`t${look.body}${look.color}${look.face}${look.hat}`, () => torso(look));
  const armL = mesh(`a${look.color}`, () => limb.arm(color));
  const armR = mesh(`a${look.color}`, () => limb.arm(color));
  const legL = mesh(`l${look.color}`, () => limb.leg(color, COLORS[look.color].shoes));
  const legR = mesh(`l${look.color}`, () => limb.leg(color, COLORS[look.color].shoes));
  armL.position.set(-b.arm[0], b.arm[1], 0);
  armR.position.set(b.arm[0], b.arm[1], 0);
  legL.position.set(-0.2, 0.46, 0);
  legR.position.set(0.2, 0.46, 0);
  fig.add(body, armL, armR, legL, legR);
  fig.userData = { armL, armR, legL, legR };
  return fig;
}

export function pose(fig, p) {
  const { armL, armR, legL, legR } = fig.userData;
  armL.rotation.z = -p.armL;
  armR.rotation.z = p.armR;
  legL.rotation.x = p.legL;
  legR.rotation.x = -p.legR;
  fig.rotation.set(0, p.turn, p.tilt);
  fig.position.set(p.x, p.y, 0);
}

const GRAVITY = 22;

export class Guest {
  radius = 0.62;
  center = 0.95; // height of the middle, for grabbing
  held = false;
  thrown = false; // picked up by the visitor and not yet landed
  waiting = false;
  facing = 0;
  energy = 1; // 0 stands still, 1 dances

  constructor(look, home, size = 1) {
    this.root = new THREE.Group();
    this.squash = new THREE.Group();
    this.root.add(this.squash);
    this.home = home.clone();
    this.pos = this.root.position;
    this.pos.copy(home);
    this.vel = new THREE.Vector3();
    this.squish = 0;
    this.squishV = 0;
    this.offbeat = (home.x * 0.13 + home.z * 0.07) % 0.12;
    this.root.scale.setScalar(size);
    this.size = size;
    this.setLook(look);
  }

  setLook(look) {
    this.look = look;
    if (this.figure) this.squash.remove(this.figure);
    this.figure = buildFigure(look);
    this.squash.add(this.figure);
  }

  pop() { this.squishV = 5; }
  get away() { return Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z); }
  get flying() { return this.pos.y > 0.06 || this.held; }

  update(dt, t, beat, calm, onLand) {
    if (!this.held) {
      this.vel.y -= GRAVITY * dt;
      if (!this.flying) {
        // On the floor: drift back to your spot.
        this.vel.x += ((this.home.x - this.pos.x) * 9 - this.vel.x * 6) * dt;
        this.vel.z += ((this.home.z - this.pos.z) * 9 - this.vel.z * 6) * dt;
      }
      this.pos.addScaledVector(this.vel, dt);
      if (this.pos.y <= 0) {
        const hit = -this.vel.y;
        this.pos.y = 0;
        this.vel.y = hit > 4 ? hit * 0.36 : 0;
        if (hit > 2.5) {
          this.squishV -= Math.min(9, hit * 0.6);
          this.thrown = false;
          onLand(this, Math.min(1, hit / 16));
        }
      }
    }
    this.squishV += (-this.squish * 190 - this.squishV * 11) * dt;
    this.squish = Math.max(-0.45, Math.min(0.4, this.squish + this.squishV * dt));

    let p = this.flying ? FLAIL(t) : this.waiting ? WAIT(beat + this.offbeat) : mix(WAIT(beat + this.offbeat), DANCE[this.look.dance](beat + this.offbeat), this.energy);
    if (calm) p = { ...WAIT(0), armL: p.armL > 2 ? 2.6 : 0.4, armR: p.armR > 2 ? 2.6 : 0.4 };
    pose(this.figure, p);
    const s = this.squish + p.squash;
    this.squash.scale.set(1 - s * 0.6, 1 + s, 1 - s * 0.6);
    this.root.rotation.y += (this.facing - this.root.rotation.y) * Math.min(1, dt * 5);
    this.root.rotation.z = this.flying ? THREE.MathUtils.clamp(-this.vel.x * 0.05, -0.8, 0.8) : this.root.rotation.z * 0.85;
  }
}
