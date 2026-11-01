import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { brushedSteel, carInterior, grille, radial } from './textures.js';
import { CAR, NOSE, loftShell, topAt } from './trainShell.js';
import { LAMP, liveryTextures } from './livery.js';

export { CAR };

/* A generic three-car electric multiple unit, modelled in metres at real
   proportions (21 m cars, 2.88 m wide, standard gauge). No operator livery or
   logos: a pearl-white body with a deep blue sweep around the nose and two thin
   stripes, blue for Bengaluru and orange for Chennai.

   Each car body is one smooth lofted shell (trainShell.js). Windscreen, sweep,
   stripes and lamps are painted onto it as one livery texture (livery.js), so
   every edge stays smooth over the curves. Other parts are merged per material
   to keep draw calls low. */

const { L, W, H, GAP, FLOOR } = CAR;
const DOOR = { w: 1.4, h: 1.95, y: 0.22 };
const MID_DOORS = [-7.5, -2.5, 2.5, 7.5];
const CAB_DOORS = [-8.1, -3.1, 1.9];
const CREW_DOOR = 4.75;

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
const rbox = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, r);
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

export function createMaterials() {
  const grain = brushedSteel();
  const interior = carInterior();
  const doorway = carInterior({ doorway: true });
  const livery = liveryTextures();
  // Pearl paint, glass and lamps all come from the livery maps; the clear coat
  // gives every region the same deep studio reflections.
  const paint = (glowMap) =>
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: livery.map,
      roughness: 1,
      roughnessMap: livery.orm,
      metalness: 1,
      metalnessMap: livery.orm,
      clearcoat: 1,
      clearcoatMap: livery.orm,
      clearcoatRoughness: 0.06,
      emissive: 0xffffff,
      emissiveMap: glowMap,
      emissiveIntensity: 2.4,
    });
  return {
    paint: paint(livery.glowFront),
    paintRear: paint(livery.glowRear),
    steelDark: new THREE.MeshPhysicalMaterial({ color: 0xd3d8df, metalness: 0.6, roughness: 0.32, roughnessMap: grain, clearcoat: 0.4 }),
    door: new THREE.MeshPhysicalMaterial({ color: 0x3a404a, metalness: 0.5, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.1 }),
    mask: new THREE.MeshPhysicalMaterial({ color: 0x07080b, metalness: 0.3, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x8a8f99,
      map: interior,
      emissive: 0xffffff,
      emissiveMap: interior,
      emissiveIntensity: 0.22,
      metalness: 0,
      roughness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
    }),
    doorway: new THREE.MeshStandardMaterial({ color: 0x9a9a9a, map: doorway, emissive: 0xffffff, emissiveMap: doorway, emissiveIntensity: 0.3, roughness: 0.8 }),
    blr: new THREE.MeshPhysicalMaterial({ color: 0x2563eb, metalness: 0.3, roughness: 0.25, clearcoat: 1 }),
    maa: new THREE.MeshPhysicalMaterial({ color: 0xea580c, metalness: 0.3, roughness: 0.25, clearcoat: 1 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x15171c, metalness: 0, roughness: 0.85 }),
    under: new THREE.MeshStandardMaterial({ color: 0x23272f, metalness: 0.5, roughness: 0.6 }),
    bogie: new THREE.MeshStandardMaterial({ color: 0x1d2027, metalness: 0.6, roughness: 0.45 }),
    wheel: new THREE.MeshStandardMaterial({ color: 0x9aa1ab, metalness: 1, roughness: 0.22 }),
    hub: new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.4, roughness: 0.5 }),
    indicator: new THREE.MeshStandardMaterial({ color: 0x402a00, emissive: 0xffa31a, emissiveIntensity: 1.6 }),
    grille: new THREE.MeshStandardMaterial({ map: grille(), metalness: 0.4, roughness: 0.6 }),
    glowHead: new THREE.SpriteMaterial({ map: radial(), color: 0xcfe6ff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }),
    glowTail: new THREE.SpriteMaterial({ map: radial(), color: 0xff3a30, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }),
  };
}

function addCar(parts, leaves, m, { kind, at, shells }) {
  const isCab = kind !== 'mid';
  const rear = kind === 'cab-rear';
  const doors = isCab ? CAB_DOORS : MID_DOORS;
  const C = (p, r, s) => at.clone().multiply(T(p, r, s));

  parts.add(shells[isCab ? 'cab' : 'mid'].geometry, rear ? m.paintRear : m.paint, C());

  const windows = isCab
    ? [[-9.75, 0.9], [-5.6, 2.3], [-0.6, 2.3], [3.35, 1.5]]
    : [[-9.45, 1.3], [-5, 2.3], [0, 2.3], [5, 2.3], [9.45, 1.3]];

  for (const side of [1, -1]) {
    const z = (side * W) / 2;
    const face = side === 1 ? 0 : Math.PI;
    const out = (d) => z + side * d;

    for (const [x, w] of windows) {
      parts.add(roundRect(w + 0.14, 1.12, 0.18), m.mask, C([x, 1.86, out(0.006)], [0, face, 0]));
      parts.add(roundRect(w, 0.98, 0.14), m.glass, C([x, 1.86, out(0.016)], [0, face, 0]));
    }

    const cy = DOOR.y + DOOR.h / 2;
    for (const d of doors) {
      parts.add(box(DOOR.w + 0.1, DOOR.h + 0.08, 0.01), m.rubber, C([d, cy, out(0.004)]));
      parts.add(box(DOOR.w, DOOR.h, 0.01), m.doorway, C([d, cy, out(0.014)], [0, face, 0]));
      parts.add(rbox(0.26, 0.07, 0.04, 0.015), m.indicator, C([d, DOOR.y + DOOR.h + 0.16, out(0.01)]));

      // Two sliding leaves per door, kept separate so they can open.
      for (const dir of [-1, 1]) {
        const lx = d + (dir * DOOR.w) / 4;
        const leaf = new Parts();
        const P = (p, r) => T(p, r);
        leaf.add(rbox(DOOR.w / 2 - 0.01, DOOR.h - 0.02, 0.035, 0.012), m.door, P([0, 0, 0]));
        leaf.add(roundRect(0.42, 0.95, 0.1), m.mask, P([0, 0.3, 0.019]));
        leaf.add(roundRect(0.36, 0.88, 0.08), m.glass, P([0, 0.3, 0.022]));
        leaf.add(box(DOOR.w / 2 - 0.01, 0.08, 0.01), m.blr, P([0, 1.14 - cy, 0.02]));
        leaf.add(box(DOOR.w / 2 - 0.01, 0.07, 0.01), m.maa, P([0, 1.235 - cy, 0.02]));
        // Seal on the inner edge; the leaf frame is mirrored on the far side.
        leaf.add(box(0.03, DOOR.h - 0.02, 0.04), m.rubber, P([(-dir * side * (DOOR.w / 2 - 0.02)) / 2, 0, 0.005]));
        const g = leaf.build();
        const world = C([lx, cy, out(0.04)], [0, face, 0]);
        world.decompose(g.position, g.quaternion, g.scale);
        // Opening direction in train space: away from the door centre.
        const centre = new THREE.Vector3(d, 0, 0).applyMatrix4(at);
        const here = new THREE.Vector3(lx, 0, 0).applyMatrix4(at);
        leaves.push({ group: g, closedX: g.position.x, dir: Math.sign(here.x - centre.x) });
      }
    }

    // The crew door behind the cab: narrow, hinged, never animated.
    if (isCab) {
      parts.add(box(0.86, DOOR.h + 0.08, 0.01), m.rubber, C([CREW_DOOR, cy, out(0.004)]));
      parts.add(rbox(0.78, DOOR.h - 0.04, 0.03, 0.012), m.door, C([CREW_DOOR, cy, out(0.016)]));
      parts.add(roundRect(0.46, 0.66, 0.09), m.mask, C([CREW_DOOR, cy + 0.4, out(0.033)], [0, face, 0]));
      parts.add(roundRect(0.4, 0.6, 0.08), m.glass, C([CREW_DOOR, cy + 0.4, out(0.036)], [0, face, 0]));
    }
  }

  // Roof: low rounded air-conditioning pods with grilles.
  const roofEnd = isCab ? NOSE.start + 0.6 : 7.4;
  for (const x of [-5.4, Math.min(5.4, roofEnd - 1.9)]) {
    parts.add(rbox(3.8, 0.34, 1.7, 0.14), m.steelDark, C([x, H + 0.1, 0]));
    parts.add(box(1.2, 0.02, 1.2), m.grille, C([x - 0.9, H + 0.28, 0]));
    parts.add(box(1.2, 0.02, 1.2), m.grille, C([x + 0.9, H + 0.28, 0]));
  }

  // Underframe equipment between the bogies.
  const kit = [[-4.2, 1.6, 0.62, 1.9], [-1.6, 2.4, 0.7, 2.1], [1.2, 1.8, 0.55, 1.7], [3.9, 2.0, 0.66, 2.0]];
  for (const [x, w, h, d] of kit) parts.add(rbox(w, h, d, 0.05), m.under, C([x, -h / 2 + 0.02, 0]));

  if (isCab) addCabDetails(parts, m, C);
}

/* Wipers parked at the foot of the windscreen, raked inwards as they rise. */
function addCabDetails(parts, m, C) {
  const on = (x, z) => new THREE.Vector3(x, topAt(x, z) + 0.02, z);
  for (const s of [1, -1]) {
    const a = on(NOSE.brow - 0.3, s * 0.62);
    const b = on(NOSE.brow - 0.75, s * 0.12);
    const along = b.clone().sub(a);
    const length = along.length();
    along.normalize();
    const up = new THREE.Vector3(0, 1, 0).addScaledVector(along, -along.y).normalize();
    const side = new THREE.Vector3().crossVectors(up, along);
    const frame = new THREE.Matrix4().makeBasis(side, up, along).setPosition(a.clone().add(b).multiplyScalar(0.5));
    parts.add(rbox(0.03, 0.025, length, 0.01), m.rubber, C().multiply(frame));
  }
}

function addGangway(parts, m, x) {
  for (let i = 0; i < 7; i++) {
    parts.add(rbox(0.05, 2.5, 2.25, 0.02), i % 2 ? m.rubber : m.under, T([x - GAP / 2 + 0.05 + i * 0.085, FLOOR + 1.45, 0]));
  }
}

function addBogie(parts, axles, m, x) {
  const P = (p, r) => T([x + p[0], p[1], p[2]], r);
  for (const z of [-0.98, 0.98]) {
    parts.add(rbox(3.0, 0.26, 0.16, 0.04), m.bogie, P([0, 0.66, z]));
    parts.add(cyl(0.3, 0.26), m.rubber, P([0, 0.94, z * 0.97]));
    for (const ax of [-1.1, 1.1]) {
      parts.add(rbox(0.34, 0.3, 0.26, 0.04), m.bogie, P([ax, 0.43, z]));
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

/* Returns { group, leaves, axles, glows, length }. Front of the train faces +x; lead nose at x = 0. */
export function buildTrain(m) {
  const group = new THREE.Group();
  const parts = new Parts();
  const leaves = [];
  const axles = [];
  const kinds = ['cab', 'mid', 'cab-rear'];
  const shells = { cab: loftShell(true), mid: loftShell(false) };
  const ats = [];

  kinds.forEach((kind, i) => {
    const cx = -L / 2 - i * (L + GAP);
    const at = T([cx, FLOOR, 0], [0, kind === 'cab-rear' ? Math.PI : 0, 0]);
    ats.push(at);
    addCar(parts, leaves, m, { kind, at, shells });
    for (const bx of [-7.2, 7.2]) addBogie(parts, axles, m, cx + bx);
    if (i > 0) addGangway(parts, m, cx + L / 2 + GAP / 2);
  });

  group.add(parts.build());
  for (const l of leaves) group.add(l.group);
  for (const a of axles) group.add(a);
  for (const g of Object.values(shells)) g.geometry.dispose();

  // Soft halos just in front of the painted head and tail lamps.
  const glows = [];
  const lamp = shells.cab.pointAt(LAMP.u, LAMP.v);
  const halo = lamp.position.clone().addScaledVector(lamp.normal, 0.12);
  for (const s of [1, -1]) {
    const local = new THREE.Vector3(halo.x, halo.y, s * halo.z);
    const head = new THREE.Sprite(m.glowHead);
    head.position.copy(local).applyMatrix4(ats[0]);
    head.scale.setScalar(1.1);
    const tail = new THREE.Sprite(m.glowTail);
    tail.position.copy(local).applyMatrix4(ats[kinds.length - 1]);
    tail.scale.setScalar(0.9);
    group.add(head, tail);
    glows.push(head, tail);
  }

  return { group, leaves, axles, glows, length: kinds.length * L + (kinds.length - 1) * GAP };
}
