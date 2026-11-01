import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { brushedSteel, carInterior, grille, ledBoard } from './textures.js';

/* A generic three-car metro set, modelled in metres at real proportions
   (21 m cars, 2.88 m wide, standard gauge). No operator livery or logos:
   stainless body with one blue (Bengaluru) and one orange (Chennai) stripe.
   Static parts are merged per material so the whole train is a few dozen draw calls. */

export const CAR = { L: 21, W: 2.88, H: 3.0, GAP: 0.6, FLOOR: 1.1, WHEEL_R: 0.43 };
const { L, W, H, GAP, FLOOR } = CAR;
const BEVEL = 0.14;
const DOOR = { w: 1.4, h: 1.95, y: 0.22 };
const MID_DOORS = [-7.5, -2.5, 2.5, 7.5];
const CAB_DOORS = [-8.1, -3.1, 1.9, 6.3];

const V = new THREE.Vector3();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
function T(p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  return new THREE.Matrix4().compose(V.clone().set(...p), Q.clone().setFromEuler(E.set(...r)), new THREE.Vector3(...s));
}

/* Collects transformed geometries per material and merges them. */
class Parts {
  constructor() {
    this.map = new Map();
  }
  add(geo, mat, matrix) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.clearGroups();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(matrix);
    if (!this.map.has(mat)) this.map.set(mat, []);
    this.map.get(mat).push(g);
  }
  build({ shadows = true } = {}) {
    const group = new THREE.Group();
    for (const [mat, list] of this.map) {
      const mesh = new THREE.Mesh(mergeGeometries(list), mat);
      mesh.castShadow = shadows;
      mesh.receiveShadow = shadows;
      group.add(mesh);
      list.forEach((g) => g.dispose());
    }
    return group;
  }
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r, h, seg = 24) => new THREE.CylinderGeometry(r, r, h, seg);

/* Flat rounded rectangle facing +z with 0–1 UVs. */
function roundRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ShapeGeometry(s, 6);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - x) / w, (uv.getY(i) - y) / h);
  return g;
}

function cabShape() {
  const x0 = -L / 2;
  const x1 = L / 2;
  const s = new THREE.Shape();
  s.moveTo(x0 + 0.3, 0);
  s.lineTo(x1 - 0.7, 0);
  s.quadraticCurveTo(x1 - 0.05, 0, x1, 0.55);
  s.lineTo(x1, 1.3);
  s.quadraticCurveTo(x1 + 0.01, 1.48, x1 - 0.1, 1.62);
  s.lineTo(x1 - 1.05, 2.72);
  s.quadraticCurveTo(x1 - 1.28, 2.99, x1 - 1.75, H);
  s.lineTo(x0 + 0.4, H);
  s.quadraticCurveTo(x0, H, x0, H - 0.4);
  s.lineTo(x0, 0.25);
  s.quadraticCurveTo(x0, 0, x0 + 0.3, 0);
  return s;
}

function midShape() {
  const x0 = -L / 2;
  const x1 = L / 2;
  const s = new THREE.Shape();
  s.moveTo(x0 + 0.25, 0);
  s.lineTo(x1 - 0.25, 0);
  s.quadraticCurveTo(x1, 0, x1, 0.25);
  s.lineTo(x1, H - 0.4);
  s.quadraticCurveTo(x1, H, x1 - 0.4, H);
  s.lineTo(x0 + 0.4, H);
  s.quadraticCurveTo(x0, H, x0, H - 0.4);
  s.lineTo(x0, 0.25);
  s.quadraticCurveTo(x0, 0, x0 + 0.25, 0);
  return s;
}

function extrudeBody(shape) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: W - BEVEL * 2,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelOffset: -BEVEL,
    bevelSegments: 6,
    curveSegments: 24,
  });
  g.translate(0, 0, -(W - BEVEL * 2) / 2);
  return g;
}

export function createMaterials() {
  const grain = brushedSteel();
  const interior = carInterior();
  const doorway = carInterior({ doorway: true });
  return {
    steel: new THREE.MeshPhysicalMaterial({
      color: 0xdfe3e8,
      metalness: 0.88,
      roughness: 0.34,
      roughnessMap: grain,
      clearcoat: 0.35,
      clearcoatRoughness: 0.3,
    }),
    steelDark: new THREE.MeshStandardMaterial({ color: 0xb6bdc7, metalness: 0.8, roughness: 0.42, roughnessMap: grain }),
    mask: new THREE.MeshPhysicalMaterial({ color: 0x0b0d12, metalness: 0.2, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x8a8f99,
      map: interior,
      emissive: 0xffffff,
      emissiveMap: interior,
      emissiveIntensity: 0.22,
      metalness: 0,
      roughness: 0.06,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
    }),
    doorway: new THREE.MeshStandardMaterial({ color: 0x9a9a9a, map: doorway, emissive: 0xffffff, emissiveMap: doorway, emissiveIntensity: 0.3, roughness: 0.8 }),
    screen: new THREE.MeshPhysicalMaterial({ color: 0x111824, metalness: 0.1, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02 }),
    blr: new THREE.MeshPhysicalMaterial({ color: 0x2563eb, metalness: 0.2, roughness: 0.3, clearcoat: 0.8 }),
    maa: new THREE.MeshPhysicalMaterial({ color: 0xea580c, metalness: 0.2, roughness: 0.3, clearcoat: 0.8 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x15171c, metalness: 0, roughness: 0.85 }),
    under: new THREE.MeshStandardMaterial({ color: 0x2a2f38, metalness: 0.5, roughness: 0.65 }),
    bogie: new THREE.MeshStandardMaterial({ color: 0x23272f, metalness: 0.55, roughness: 0.5 }),
    wheel: new THREE.MeshStandardMaterial({ color: 0x8b929c, metalness: 0.95, roughness: 0.28 }),
    hub: new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.4, roughness: 0.5 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d6, emissiveIntensity: 3 }),
    drl: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdff1ff, emissiveIntensity: 2.4 }),
    tail: new THREE.MeshStandardMaterial({ color: 0x400404, emissive: 0xff2020, emissiveIntensity: 2 }),
    indicator: new THREE.MeshStandardMaterial({ color: 0x402a00, emissive: 0xffa31a, emissiveIntensity: 1.6 }),
    led: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: ledBoard('METRO  BLR — MAA'), emissiveIntensity: 1.6 }),
    grille: new THREE.MeshStandardMaterial({ map: grille(), metalness: 0.4, roughness: 0.6 }),
  };
}

/* Spans of x along a car side that are not covered by doors, for stripes. */
function gaps(doors, from, to) {
  const out = [];
  let start = from;
  for (const d of [...doors].sort((a, b) => a - b)) {
    const a = d - DOOR.w / 2 - 0.04;
    if (a > start) out.push([start, a]);
    start = d + DOOR.w / 2 + 0.04;
  }
  if (to > start) out.push([start, to]);
  return out;
}

function addCar(parts, leaves, m, { kind, at }) {
  const isCab = kind !== 'mid';
  const doors = isCab ? CAB_DOORS : MID_DOORS;
  const C = (p, r, s) => at.clone().multiply(T(p, r, s));

  parts.add(extrudeBody(isCab ? cabShape() : midShape()), m.steel, C());

  // Windows, between and beyond the doors.
  const windows = isCab
    ? [[-9.75, 0.9], [-5.6, 2.3], [-0.6, 2.3], [4.1, 2.3], [7.75, 0.8]]
    : [[-9.45, 1.3], [-5, 2.3], [0, 2.3], [5, 2.3], [9.45, 1.3]];

  for (const side of [1, -1]) {
    const z = (side * W) / 2;
    const face = side === 1 ? 0 : Math.PI;
    const out = (d) => z + side * d;

    for (const [x, w] of windows) {
      parts.add(roundRect(w + 0.14, 1.12, 0.16), m.mask, C([x, 1.86, out(0.012)], [0, face, 0]));
      parts.add(roundRect(w, 0.98, 0.12), m.glass, C([x, 1.86, out(0.024)], [0, face, 0]));
    }

    // Livery stripes, broken at each door so open doorways stay clean.
    const stripeEnd = isCab ? L / 2 - 0.3 : L / 2 - 0.15;
    for (const [a, b] of gaps(doors, -L / 2 + 0.15, stripeEnd)) {
      parts.add(box(b - a, 0.15, 0.012), m.blr, C([(a + b) / 2, 1.13, out(0.01)]));
      parts.add(box(b - a, 0.15, 0.012), m.maa, C([(a + b) / 2, 0.95, out(0.01)]));
    }
    // Roof gutter and lower body line.
    parts.add(box(L - 0.6, 0.05, 0.03), m.rubber, C([0, 2.82, out(0.02)]));
    parts.add(box(L - 0.4, 0.06, 0.02), m.steelDark, C([0, 0.2, out(0.012)]));

    for (const d of doors) {
      const cy = DOOR.y + DOOR.h / 2;
      parts.add(box(DOOR.w + 0.1, DOOR.h + 0.08, 0.01), m.rubber, C([d, cy, out(0.008)]));
      parts.add(box(DOOR.w, DOOR.h, 0.01), m.doorway, C([d, cy, out(0.022)], [0, face, 0]));
      parts.add(box(0.22, 0.06, 0.03), m.indicator, C([d, DOOR.y + DOOR.h + 0.16, out(0.02)]));

      // Two sliding leaves per door, kept separate so they can open.
      for (const dir of [-1, 1]) {
        const lx = d + (dir * DOOR.w) / 4;
        const leaf = new Parts();
        const P = (p, r) => T(p, r);
        leaf.add(box(DOOR.w / 2 - 0.01, DOOR.h - 0.02, 0.035), m.steelDark, P([0, 0, 0]));
        leaf.add(roundRect(0.42, 0.95, 0.1), m.mask, P([0, 0.3, 0.019]));
        leaf.add(roundRect(0.36, 0.88, 0.08), m.glass, P([0, 0.3, 0.022]));
        leaf.add(box(DOOR.w / 2 - 0.01, 0.15, 0.01), m.blr, P([0, 1.13 - cy, 0.02]));
        leaf.add(box(DOOR.w / 2 - 0.01, 0.15, 0.01), m.maa, P([0, 0.95 - cy, 0.02]));
        // Seal on the inner edge; the leaf frame is mirrored on the far side.
        leaf.add(box(0.03, DOOR.h - 0.02, 0.04), m.rubber, P([(-dir * side * (DOOR.w / 2 - 0.02)) / 2, 0, 0.005]));
        const g = leaf.build();
        g.matrixAutoUpdate = true;
        const world = C([lx, cy, out(0.055)], [0, face, 0]);
        world.decompose(g.position, g.quaternion, g.scale);
        // Opening direction in train space: away from the door centre.
        const centre = new THREE.Vector3(d, 0, 0).applyMatrix4(at);
        const here = new THREE.Vector3(lx, 0, 0).applyMatrix4(at);
        leaves.push({ group: g, closedX: g.position.x, dir: Math.sign(here.x - centre.x) });
      }
    }
  }

  // Roof: two air-conditioning units with grilles.
  for (const x of [-5.4, 5.4]) {
    parts.add(box(3.8, 0.36, 1.95), m.steelDark, C([x, H + 0.17, 0]));
    parts.add(box(1.2, 0.02, 1.4), m.grille, C([x - 0.9, H + 0.36, 0]));
    parts.add(box(1.2, 0.02, 1.4), m.grille, C([x + 0.9, H + 0.36, 0]));
  }

  // Underframe equipment between the bogies.
  const kit = [[-4.2, 1.6, 0.62, 1.9], [-1.6, 2.4, 0.7, 2.1], [1.2, 1.8, 0.55, 1.7], [3.9, 2.0, 0.66, 2.0]];
  for (const [x, w, h, d] of kit) parts.add(box(w, h, d), m.under, C([x, -h / 2 + 0.02, 0]));
  parts.add(box(L - 2, 0.12, W - 0.3), m.under, C([0, 0.02, 0]));

  if (isCab) addCabFront(parts, m, C, kind === 'cab-rear');
}

function addCabFront(parts, m, C, rear) {
  const lamp = rear ? m.tail : m.lamp;
  const drl = rear ? m.tail : m.drl;
  const x1 = L / 2;
  // Windscreen sits on the straight slope from (x1 - 0.1, 1.62) to (x1 - 1.05, 2.72).
  const a = [x1 - 0.1, 1.62];
  const b = [x1 - 1.05, 2.72];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);
  const nx = dy / len;
  const ny = -dx / len;
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const onSlope = (along, off, w, h, d, mat) =>
    parts.add(box(w, h, d), mat, C([mid[0] + Math.cos(ang) * along + nx * off, mid[1] + Math.sin(ang) * along + ny * off, 0], [0, 0, ang]));

  onSlope(0.02, 0.012, len * 1.04, 0.02, W - 0.26, m.mask);
  onSlope(-0.08, 0.03, len * 0.78, 0.02, W - 0.5, m.screen);
  onSlope(len * 0.38, 0.034, len * 0.16, 0.012, W - 0.9, m.led);
  for (const z of [-0.45, 0.45]) {
    parts.add(box(0.03, 0.04, 0.9), m.rubber, C([mid[0] + nx * 0.05 - 0.15, mid[1] + ny * 0.05 - 0.2, z], [0, 0, ang + 0.4]));
  }

  // Black lower mask, headlight clusters and daytime running lights.
  parts.add(box(0.03, 0.62, W - 0.32), m.mask, C([x1 + 0.005, 1.0, 0]));
  // Slim rectangular LED clusters at the outer corners (a light bar over a lamp block).
  for (const side of [1, -1]) {
    parts.add(box(0.03, 0.045, 0.52), drl, C([x1 + 0.025, 1.2, side * 0.93]));
    parts.add(box(0.03, 0.1, 0.26), lamp, C([x1 + 0.025, 1.04, side * 1.05]));
    parts.add(box(0.03, 0.1, 0.12), lamp, C([x1 + 0.025, 1.04, side * 0.84]));
  }
  // Anti-climber, coupler, obstacle deflector.
  for (const y of [0.3, 0.38, 0.46]) parts.add(box(0.1, 0.04, 1.7), m.under, C([x1 + 0.05, y, 0]));
  parts.add(box(0.7, 0.24, 0.4), m.under, C([x1 + 0.2, -0.22, 0]));
  parts.add(box(0.12, 0.5, W - 0.6), m.under, C([x1 - 0.3, -0.45, 0], [0, 0, -0.35]));
}

function addGangway(parts, m, x) {
  for (let i = 0; i < 7; i++) {
    parts.add(box(0.05, 2.5, 2.25), i % 2 ? m.rubber : m.under, T([x - GAP / 2 + 0.05 + i * 0.085, FLOOR + 1.45, 0]));
  }
}

function addBogie(parts, axles, m, x) {
  const P = (p, r) => T([x + p[0], p[1], p[2]], r);
  for (const z of [-0.98, 0.98]) {
    parts.add(box(3.0, 0.26, 0.16), m.bogie, P([0, 0.66, z]));
    parts.add(cyl(0.3, 0.26), m.rubber, P([0, 0.94, z * 0.97]));
    for (const ax of [-1.1, 1.1]) {
      parts.add(box(0.34, 0.3, 0.26), m.bogie, P([ax, 0.43, z]));
      parts.add(cyl(0.11, 0.3, 12), m.under, P([ax, 0.7, z]));
    }
  }
  for (const tx of [-0.35, 0.35]) parts.add(box(0.28, 0.24, 1.8), m.bogie, P([tx, 0.62, 0]));
  // Third-rail collector shoe.
  for (const ax of [-1.6, 1.6]) parts.add(box(0.35, 0.06, 0.3), m.under, P([ax, 0.18, 1.25]));

  for (const ax of [-1.1, 1.1]) {
    const a = new Parts();
    a.add(cyl(0.085, 1.6, 16), m.bogie, T([0, 0, 0], [Math.PI / 2, 0, 0]));
    for (const z of [-0.7175, 0.7175]) {
      a.add(cyl(CAR.WHEEL_R, 0.13, 32), m.wheel, T([0, 0, z], [Math.PI / 2, 0, 0]));
      a.add(cyl(CAR.WHEEL_R + 0.03, 0.03, 32), m.wheel, T([0, 0, z - Math.sign(z) * 0.06], [Math.PI / 2, 0, 0]));
      a.add(cyl(0.14, 0.15, 16), m.hub, T([0, 0, z + Math.sign(z) * 0.01], [Math.PI / 2, 0, 0]));
      // Off-centre marks so a turning wheel reads as turning.
      a.add(box(0.06, 0.18, 0.02), m.hub, T([0, 0.26, z + Math.sign(z) * 0.075]));
      a.add(box(0.06, 0.18, 0.02), m.hub, T([0, -0.26, z + Math.sign(z) * 0.075]));
    }
    const g = a.build();
    g.position.set(x + ax, CAR.WHEEL_R, 0);
    axles.push(g);
  }
}

/* Returns { group, leaves, axles, length }. Front of the train faces +x; lead nose at x = 0. */
export function buildTrain(m) {
  const group = new THREE.Group();
  const parts = new Parts();
  const leaves = [];
  const axles = [];
  const kinds = ['cab', 'mid', 'cab-rear'];

  kinds.forEach((kind, i) => {
    const cx = -L / 2 - i * (L + GAP);
    const at = T([cx, FLOOR, 0], [0, kind === 'cab-rear' ? Math.PI : 0, 0]);
    addCar(parts, leaves, m, { kind, at });
    for (const bx of [-7.2, 7.2]) addBogie(parts, axles, m, cx + bx);
    if (i > 0) addGangway(parts, m, cx + L / 2 + GAP / 2);
  });

  group.add(parts.build());
  for (const l of leaves) group.add(l.group);
  for (const a of axles) group.add(a);

  return { group, leaves, axles, length: kinds.length * L + (kinds.length - 1) * GAP };
}
