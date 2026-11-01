import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { brushedSteel, carInterior, grille, ledBoard, radial } from './textures.js';

/* A generic three-car metro set, modelled in metres at real proportions
   (21 m cars, 2.88 m wide, standard gauge). No operator livery or logos:
   polished stainless body with one blue (Bengaluru) and one orange (Chennai) stripe.

   Each car body is one smooth lofted shell: a rounded cross-section swept along
   the car and sculpted into a raked nose on the cab cars. Windscreen, black face,
   headlights and stripes are painted onto that shell as material regions, so they
   wrap the curves with no seams. Parts are merged per material to keep draw calls low. */

export const CAR = { L: 21, W: 2.88, H: 3.0, GAP: 0.6, FLOOR: 1.1, WHEEL_R: 0.43 };
const { L, W, H, GAP, FLOOR } = CAR;
const DOOR = { w: 1.4, h: 1.95, y: 0.22 };
const MID_DOORS = [-7.5, -2.5, 2.5, 7.5];
const CAB_DOORS = [-8.1, -3.1, 1.9, 6.3];
const NOSE = 2.9; // length of the sculpted cab nose
const CAP_FRONT = 0.55; // rounding of the very front
const CAP_END = 0.2; // rounding at coupled ends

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
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => {
  const c = clamp01(v);
  return c * c * (3 - 2 * c);
};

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

/* ---------- The lofted body ---------- */

/* Right half of the cross-section, bottom centre → roof centre, as [z, y].
   Heights 1.10/1.18/1.20/1.27 are sampled exactly so the stripes have crisp edges. */
function halfSection() {
  const b = W / 2;
  const pts = [[0, 0], [0.55, 0], [1.0, 0], [b - 0.25, 0]];
  for (const a of [-60, -30]) {
    const r = (a * Math.PI) / 180;
    pts.push([b - 0.25 + 0.25 * Math.cos(r), 0.25 + 0.25 * Math.sin(r)]);
  }
  for (const y of [0.25, 0.5, 0.75, 0.95, 1.1, 1.18, 1.2, 1.27, 1.4, 1.6, 1.85, 2.1, 2.4]) pts.push([b, y]);
  // Shoulder: an elliptical sweep into the roof.
  for (let i = 1; i <= 14; i++) {
    const a = (i / 14) * (Math.PI / 2);
    pts.push([b - 0.6 + 0.6 * Math.cos(a), 2.4 + 0.52 * Math.sin(a)]);
  }
  // Gently arched roof.
  for (const z of [0.8, 0.74, 0.7, 0.66, 0.55, 0.42, 0.28, 0.14, 0]) pts.push([z, 2.92 + 0.08 * (1 - (z / 0.84) ** 2)]);
  return pts;
}
const HALF = halfSection();
const RING = [...HALF, ...HALF.slice(1, -1).reverse().map(([z, y]) => [-z, y])];

const noseT = (x) => clamp01((x - (L / 2 - NOSE)) / NOSE);
// Roof line drops from full height into a raked windscreen and a low, rounded face.
const topFactor = (t) => 1 - (1 - 1.5 / H) * smooth((t - 0.14) / 0.74);
// Slight taper in plan towards the nose.
const widthFactor = (t) => 1 - 0.1 * smooth((t - 0.35) / 0.65);

/* Rings along a car as { x, k }: k scales the ring about its centre. Each end gets a
   rounded edge (k 1 → 0.78) and then a flat, slightly domed face closed to a point. */
function endRings(xEnd, dir, edge, dome) {
  const out = [];
  for (const u of [0, 0.3, 0.55, 0.75, 0.88, 0.96, 1]) out.push({ x: xEnd - dir * edge * (1 - u), k: 1 - 0.22 * (1 - Math.sqrt(1 - u * u)) });
  for (const k of [0.62, 0.44, 0.26, 0.1, 0]) out.push({ x: xEnd + dir * dome * (1 - (k / 0.78) ** 2), k });
  return out;
}

function slices(cab) {
  const rear = endRings(-L / 2, -1, CAP_END, 0.015).reverse();
  const xs = [...rear];
  const bodyEnd = cab ? L / 2 - NOSE : L / 2 - CAP_END;
  for (let x = -L / 2 + CAP_END + 0.5; x < bodyEnd - 0.05; x += 0.5) xs.push({ x, k: 1 });
  if (cab) {
    for (let x = bodyEnd; x < L / 2 - CAP_FRONT - 0.01; x += 0.06) xs.push({ x, k: 1 });
    xs.push(...endRings(L / 2, 1, CAP_FRONT, 0));
  } else {
    xs.push(...endRings(L / 2, 1, CAP_END, 0.015));
  }
  return xs;
}

function ringAt({ x, k }, cab) {
  const t = cab ? noseT(x) : 0;
  const yf = cab ? topFactor(t) : 1;
  const wf = cab ? widthFactor(t) : 1;
  const yc = (H * yf) / 2;
  return {
    hw: (W / 2) * wf * k,
    pts: RING.map(([z, y]) => [x, yc + (y * yf - yc) * k, z * wf * k, y]),
  };
}

function classify(cab, x, y, z, ty, hw) {
  const side = Math.abs(z);
  const rel = hw > 0.001 ? side / hw : 0;
  if (ty < 0.04 && x > -L / 2 + 0.3 && x < L / 2 - 0.6) return 'under';
  // The rounded edge between windscreen and face is black; the flat face itself
  // gets a separate panel and lamps in addCabDetails.
  if (cab && x > L / 2 - 0.55 && x < L / 2 - 0.001 && y > 0.86 && side < 1.05) return 'mask';
  if (cab) {
    const t = noseT(x);
    // Three-pane wraparound windscreen, with a silver brow and slim pillars.
    const start = ty > 2.66 ? 0.3 : 0.2;
    if (t > start && t < 0.85 && ty > 1.55) {
      // Pillars run along the slope between roof samples z = 0.66 and 0.70.
      if (ty > 2.9 && Math.abs(rel - 0.472) < 0.014) return 'steel';
      return 'glass';
    }
  }
  if (rel > 0.9 && (!cab || noseT(x) < 0.17)) {
    if (ty > 1.1 && ty < 1.18) return 'blr';
    if (ty > 1.2 && ty < 1.27) return 'maa';
  }
  return 'steel';
}

/* Returns { key: geometry } for one car shell, sharing smooth normals across regions. */
function loftBody(cab) {
  const xs = slices(cab);
  const N = RING.length;
  const pos = [];
  const uv = [];
  const meta = [];
  for (const sl of xs) {
    const { hw, pts } = ringAt(sl, cab);
    for (const [px, py, pz, ty] of pts) {
      pos.push(px, py, pz);
      uv.push(px, py);
      meta.push([px, py, pz, ty, hw]);
    }
  }
  const buckets = {};
  for (let r = 0; r < xs.length - 1; r++) {
    for (let j = 0; j < N; j++) {
      const j1 = (j + 1) % N;
      const a = r * N + j;
      const b = r * N + j1;
      const c = (r + 1) * N + j1;
      const d = (r + 1) * N + j;
      const q = [a, b, c, d].map((i) => meta[i]);
      const avg = (i) => q.reduce((s, v) => s + v[i], 0) / 4;
      const key = classify(cab, avg(0), avg(1), avg(2), avg(3), avg(4));
      (buckets[key] ||= []).push(a, b, c, a, c, d);
    }
  }

  const base = new THREE.BufferGeometry();
  base.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  base.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  base.setIndex(Object.values(buckets).flat());
  base.computeVertexNormals();

  // Make sure normals face outwards: a mid-height vertex on the +z side should point +z.
  const probe = Math.floor(xs.length / 2) * N + HALF.findIndex(([z, y]) => z === W / 2 && y === 1.4);
  const flip = base.attributes.normal.getZ(probe) < 0;
  const out = {};
  for (const [key, idx] of Object.entries(buckets)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', base.attributes.position);
    g.setAttribute('normal', base.attributes.normal);
    g.setAttribute('uv', base.attributes.uv);
    const ordered = flip ? idx.map((_, i) => idx[i - (i % 3) + (2 - (i % 3))]) : idx;
    g.setIndex(ordered);
    out[key] = g;
  }
  if (flip) {
    const n = base.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  }
  return out;
}

/* Height of the nose's top centre line at x (cab cars). */
const noseTop = (x) => H * topFactor(noseT(x));

export function createMaterials() {
  const grain = brushedSteel();
  const interior = carInterior();
  const doorway = carInterior({ doorway: true });
  return {
    steel: new THREE.MeshPhysicalMaterial({
      color: 0xe9ecf0,
      metalness: 1,
      roughness: 0.2,
      roughnessMap: grain,
      clearcoat: 0.7,
      clearcoatRoughness: 0.12,
    }),
    steelDark: new THREE.MeshPhysicalMaterial({ color: 0xc9ced6, metalness: 1, roughness: 0.28, roughnessMap: grain, clearcoat: 0.4 }),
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
    screen: new THREE.MeshPhysicalMaterial({ color: 0x03050a, metalness: 0, roughness: 0.12, envMapIntensity: 0.28 }),
    blr: new THREE.MeshPhysicalMaterial({ color: 0x2563eb, metalness: 0.3, roughness: 0.25, clearcoat: 1 }),
    maa: new THREE.MeshPhysicalMaterial({ color: 0xea580c, metalness: 0.3, roughness: 0.25, clearcoat: 1 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x15171c, metalness: 0, roughness: 0.85 }),
    under: new THREE.MeshStandardMaterial({ color: 0x23272f, metalness: 0.5, roughness: 0.6 }),
    bogie: new THREE.MeshStandardMaterial({ color: 0x1d2027, metalness: 0.6, roughness: 0.45 }),
    wheel: new THREE.MeshStandardMaterial({ color: 0x9aa1ab, metalness: 1, roughness: 0.22 }),
    hub: new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.4, roughness: 0.5 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe8f3ff, emissiveIntensity: 4 }),
    drl: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xd9ecff, emissiveIntensity: 3 }),
    tail: new THREE.MeshStandardMaterial({ color: 0x400404, emissive: 0xff2020, emissiveIntensity: 2.5 }),
    indicator: new THREE.MeshStandardMaterial({ color: 0x402a00, emissive: 0xffa31a, emissiveIntensity: 1.6 }),
    led: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: ledBoard('METRO  BLR — MAA'), emissiveIntensity: 1.6 }),
    grille: new THREE.MeshStandardMaterial({ map: grille(), metalness: 0.4, roughness: 0.6 }),
    glowHead: new THREE.SpriteMaterial({ map: radial(), color: 0xcfe6ff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }),
    glowTail: new THREE.SpriteMaterial({ map: radial(), color: 0xff3a30, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }),
  };
}

function addCar(parts, leaves, m, { kind, at }) {
  const isCab = kind !== 'mid';
  const rear = kind === 'cab-rear';
  const doors = isCab ? CAB_DOORS : MID_DOORS;
  const C = (p, r, s) => at.clone().multiply(T(p, r, s));

  const shellMat = { steel: m.steel, glass: m.screen, mask: m.mask, lamp: rear ? m.tail : m.lamp, blr: m.blr, maa: m.maa, under: m.under };
  for (const [key, geo] of Object.entries(loftBody(isCab))) parts.add(geo, shellMat[key], C());

  const windows = isCab
    ? [[-9.75, 0.9], [-5.6, 2.3], [-0.6, 2.3], [4.1, 2.3]]
    : [[-9.45, 1.3], [-5, 2.3], [0, 2.3], [5, 2.3], [9.45, 1.3]];

  for (const side of [1, -1]) {
    const z = (side * W) / 2;
    const face = side === 1 ? 0 : Math.PI;
    const out = (d) => z + side * d;

    for (const [x, w] of windows) {
      parts.add(roundRect(w + 0.14, 1.12, 0.18), m.mask, C([x, 1.86, out(0.006)], [0, face, 0]));
      parts.add(roundRect(w, 0.98, 0.14), m.glass, C([x, 1.86, out(0.016)], [0, face, 0]));
    }

    for (const d of doors) {
      const cy = DOOR.y + DOOR.h / 2;
      parts.add(box(DOOR.w + 0.1, DOOR.h + 0.08, 0.01), m.rubber, C([d, cy, out(0.004)]));
      parts.add(box(DOOR.w, DOOR.h, 0.01), m.doorway, C([d, cy, out(0.014)], [0, face, 0]));
      parts.add(rbox(0.26, 0.07, 0.04, 0.015), m.indicator, C([d, DOOR.y + DOOR.h + 0.16, out(0.01)]));

      // Two sliding leaves per door, kept separate so they can open.
      for (const dir of [-1, 1]) {
        const lx = d + (dir * DOOR.w) / 4;
        const leaf = new Parts();
        const P = (p, r) => T(p, r);
        leaf.add(rbox(DOOR.w / 2 - 0.01, DOOR.h - 0.02, 0.035, 0.012), m.steelDark, P([0, 0, 0]));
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
  }

  // Roof: low rounded air-conditioning pods with grilles.
  const roofEnd = isCab ? L / 2 - NOSE - 0.6 : 7.4;
  for (const x of [-5.4, Math.min(5.4, roofEnd - 1.9)]) {
    parts.add(rbox(3.8, 0.34, 1.7, 0.14), m.steelDark, C([x, H + 0.1, 0]));
    parts.add(box(1.2, 0.02, 1.2), m.grille, C([x - 0.9, H + 0.28, 0]));
    parts.add(box(1.2, 0.02, 1.2), m.grille, C([x + 0.9, H + 0.28, 0]));
  }

  // Underframe equipment between the bogies.
  const kit = [[-4.2, 1.6, 0.62, 1.9], [-1.6, 2.4, 0.7, 2.1], [1.2, 1.8, 0.55, 1.7], [3.9, 2.0, 0.66, 2.0]];
  for (const [x, w, h, d] of kit) parts.add(rbox(w, h, d, 0.05), m.under, C([x, -h / 2 + 0.02, 0]));

  if (isCab) addCabDetails(parts, m, C, rear);
}

function addCabDetails(parts, m, C, rear) {
  // Destination board and wipers lie on the windscreen slope.
  const onSlope = (t, w, depth, mat, off = 0.02) => {
    const x = L / 2 - NOSE + t * NOSE;
    const y = noseTop(x);
    const dy = noseTop(x + 0.02) - noseTop(x - 0.02);
    const ang = Math.atan2(dy, 0.04);
    parts.add(box(w, 0.012, depth), mat, C([x - Math.sin(ang) * off, y + Math.cos(ang) * off, 0], [0, 0, ang]));
  };
  if (!rear) onSlope(0.36, 0.16, 1.0, m.led);
  for (const z of [-0.36, 0.36]) {
    const x = L / 2 - NOSE + 0.8 * NOSE;
    const y = noseTop(x);
    parts.add(box(0.04, 0.03, 0.62), m.rubber, C([x - 0.02, y + 0.02 - 0.15, z], [0, 0, -0.9]));
  }

  // The face: a black panel under the windscreen with swept LED lamps at its corners.
  const x1 = L / 2;
  const toFace = [0, Math.PI / 2, 0];
  parts.add(roundRect(1.94, 0.58, 0.22), m.mask, C([x1 + 0.004, 1.05, 0], toFace));
  const lamp = rear ? m.tail : m.lamp;
  for (const s of [1, -1]) {
    // On the face, local +x points towards -z, so the outer end is at -s.
    const o = -s;
    const sw = new THREE.Shape();
    sw.moveTo(o * -0.2, -0.05);
    sw.lineTo(o * 0.17, -0.035);
    sw.quadraticCurveTo(o * 0.29, -0.01, o * 0.25, 0.075);
    sw.lineTo(o * -0.17, 0.045);
    sw.quadraticCurveTo(o * -0.27, 0.0, o * -0.2, -0.05);
    const g = new THREE.ShapeGeometry(sw, 8);
    parts.add(g, lamp, C([x1 + 0.009, 1.1, s * 0.66], toFace));
    parts.add(roundRect(0.4, 0.022, 0.011), rear ? m.tail : m.drl, C([x1 + 0.009, 0.97, s * 0.66], toFace));
  }

  // Lower nose: buffer pods, coupler in a dark recess, and an obstacle deflector.
  for (const s of [1, -1]) parts.add(rbox(0.36, 0.3, 0.4, 0.05), m.mask, C([x1 - 0.1, 0.42, s * 0.82]));
  parts.add(rbox(0.3, 0.5, 0.9, 0.06), m.under, C([x1 - 0.1, 0.38, 0]));
  parts.add(rbox(0.5, 0.2, 0.32, 0.04), m.bogie, C([x1 + 0.02, 0.3, 0]));
  parts.add(box(0.14, 0.45, W - 0.6), m.under, C([x1 - 0.35, -0.3, 0], [0, 0, -0.35]));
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

  // Soft halos over the headlights and tail lights.
  const glows = [];
  const rearX = -(kinds.length - 1) * (L + GAP) - L;
  for (const s of [1, -1]) {
    const head = new THREE.Sprite(m.glowHead);
    head.position.set(-0.2, FLOOR + 1.12, s * 0.95);
    head.scale.setScalar(1.6);
    const tail = new THREE.Sprite(m.glowTail);
    tail.position.set(rearX + 0.2, FLOOR + 1.12, s * 0.95);
    tail.scale.setScalar(1.3);
    group.add(head, tail);
    glows.push(head, tail);
  }

  return { group, leaves, axles, glows, length: kinds.length * L + (kinds.length - 1) * GAP };
}
