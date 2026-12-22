import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CAR, NOSE, faceAt, loftShell, topAt } from './trainShell.js';
import { LAMP } from './livery.js';
import { DOORS } from './materials.js';
import { BOARD_RATIO } from './textures.js';

/* A generic three-car electric multiple unit, modelled in metres at real
   proportions (21 m cars, 2.88 m wide, standard gauge, 86 cm wheels). It wears
   no operator's livery, logo or lettering: only its city's colour, and the
   city's name on the destination boards.

   buildTrainKit() makes the geometry once. Each Train is that kit with one
   city's materials: parts that never move against each other are merged by
   material, and the door leaves and wheelsets are instanced. Train space has x
   forwards with the lead nose at 0, y up from the top of the rail. */

export { CAR };
const { L, W, H, GAP, FLOOR, WHEEL_R } = CAR;
export const TRAIN_LENGTH = 3 * L + 2 * GAP;
const SIDE = W / 2;
const DOOR_TRAVEL = 0.655;
const GAUGE = 0.7175; // rail centre from the track's middle
const BOGIES = [-7.2, 7.2];
const AXLES = [-1.1, 1.1];

const INK = {
  black: 0x10131a,
  rubber: 0x171a22,
  under: 0x272d38,
  underLight: 0x3a4250,
  frame: 0x20252f,
  roof: 0x8d96a4,
  roofDark: 0x59616f,
  steel: 0xb9c0cb,
  tread: 0x8b93a0,
};

const V = new THREE.Vector3();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const S = new THREE.Vector3();
const T = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) =>
  new THREE.Matrix4().compose(V.set(...p), Q.setFromEuler(E.set(...r)), S.set(...s));

/* Collects parts by material. Each vertex remembers its colour, and where it
   sits in its own car, which the paint and glass need. */
class Parts {
  constructor() {
    this.lists = {};
    this.place(new THREE.Matrix4(), 1);
  }
  place(at, kind) {
    this.at = at;
    this.kind = kind;
  }
  add(geo, material, local = new THREE.Matrix4(), color = 0xffffff) {
    const g = geo.clone();
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    g.clearGroups();
    g.applyMatrix4(local);
    const n = g.attributes.position.count;
    const { array } = g.attributes.position;
    const car = new Float32Array(n * 4);
    const paint = new THREE.Color(color);
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      car.set([array[i * 3], array[i * 3 + 1], array[i * 3 + 2], this.kind], i * 4);
      colors.set([paint.r, paint.g, paint.b], i * 3);
    }
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.setAttribute('car', new THREE.BufferAttribute(car, 4));
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.applyMatrix4(this.at);
    (this.lists[material] ??= []).push(g);
  }
  merged() {
    return Object.fromEntries(
      Object.entries(this.lists).map(([material, list]) => {
        const geo = mergeGeometries(list);
        list.forEach((g) => g.dispose());
        // Each material keeps only what it reads.
        const reads = { paint: ['car'], glass: ['car'], doorway: ['car'], sign: ['uv'], matt: ['color'], metal: ['color'], leaf: [] }[material];
        for (const k of ['uv', 'car', 'color']) if (!reads.includes(k)) geo.deleteAttribute(k);
        geo.computeBoundingSphere();
        return [material, geo];
      }),
    );
  }
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const rbox = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 1, r);
const rod = (r, h, seg = 12) => new THREE.CylinderGeometry(r, r, h, seg);

/* A flat rounded rectangle facing +z. */
function pane(w, h, r) {
  const s = new THREE.Shape();
  const [x, y] = [-w / 2, -h / 2];
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return new THREE.ShapeGeometry(s, 5);
}

/* A flat outline in x and y, given thickness across the train. */
function plate(points, depth, bevel = 0.018) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, steps: 1 });
  g.translate(0, 0, -depth / 2 + bevel);
  return g;
}

/* A rounded box whose top is smaller than its foot. */
function hump(w, h, d, taperX, taperZ, r = 0.05) {
  const g = rbox(w, h, d, r);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const up = (p.getY(i) + h / 2) / h;
    p.setX(i, p.getX(i) * (1 - (taperX / (w / 2)) * up));
    p.setZ(i, p.getZ(i) * (1 - (taperZ / (d / 2)) * up));
  }
  g.computeVertexNormals();
  return g;
}

// Panes between the doors, as [from, to] along the car. The cab's own side window is part of the visor.
const PANES = {
  cab: [[-10.12, -9.04], [-7.16, -5.68], [-5.52, -4.04], [-2.16, -0.68], [-0.52, 0.96], [2.84, 4.16]],
  mid: [[-10.12, -8.44], [-6.56, -5.08], [-4.92, -3.44], [-1.56, -0.08], [0.08, 1.56], [3.44, 4.92], [5.08, 6.56], [8.44, 10.12]],
};
const CREW_DOOR = 4.76;

function addSides(parts, leaves, kind, cx) {
  const mid = kind === 1;
  const facing = kind === 2 ? -1 : 1;
  const doors = mid ? DOORS.mid : DOORS.cab;
  const height = DOORS.y1 - DOORS.y0;
  const cy = (DOORS.y0 + DOORS.y1) / 2;

  for (const side of [1, -1]) {
    const face = side === 1 ? 0 : Math.PI;
    const out = (d) => side * (SIDE + d);
    const on = (x, y, d) => T([x, y, out(d)], [0, face, 0]);

    for (const [a, b] of mid ? PANES.mid : PANES.cab) parts.add(pane(b - a, 0.9, 0.07), 'glass', on((a + b) / 2, 1.83, 0.007));

    for (const d of doors) {
      // The opening: a lit doorway set back inside the body, with its lining and sill.
      parts.add(pane(DOORS.half * 2 + 0.02, height, 0.001), 'doorway', on(d, cy, -0.085));
      for (const e of [-1, 1]) parts.add(box(0.05, height, 0.1), 'matt', on(d + e * (DOORS.half + 0.012), cy, -0.045), INK.rubber);
      parts.add(box(DOORS.half * 2, 0.05, 0.1), 'matt', on(d, DOORS.y1 + 0.012, -0.045), INK.rubber);
      parts.add(box(DOORS.half * 2 + 0.16, 0.035, 0.17), 'metal', on(d, DOORS.y0 - 0.02, -0.01), INK.steel);
      // The rail the leaves hang from, long enough for both to slide clear.
      parts.add(rbox(2.86, 0.09, 0.075, 0.02), 'matt', on(d, DOORS.y1 + 0.075, 0.034), INK.black);
      parts.add(box(2.86, 0.02, 0.03), 'metal', on(d, DOORS.y0 - 0.012, 0.034), INK.roofDark);
      for (const dir of [-1, 1]) {
        const x = d + dir * DOORS.half * 0.5;
        leaves.push({ x: cx + facing * x, y: FLOOR + cy, z: facing * out(0.034), turn: facing * side === 1 ? 0 : Math.PI, slide: facing * dir * DOOR_TRAVEL, cx, facing, kind });
      }
    }

    // City name above the windows.
    const board = 0.98;
    for (const x of mid ? [-4.18, 4.18] : [0.22]) parts.add(new THREE.PlaneGeometry(board, board / BOARD_RATIO), 'sign', on(x, 2.19, 0.009));

    if (!mid) {
      // Crew door: shut lines, a handle, and grab rails either side.
      const w = 0.8;
      const h = 1.96;
      for (const e of [-1, 1]) parts.add(box(0.014, h, 0.006), 'matt', on(CREW_DOOR + (e * w) / 2, cy, 0.002), INK.black);
      parts.add(box(w, 0.014, 0.006), 'matt', on(CREW_DOOR, DOORS.y0, 0.002), INK.black);
      parts.add(rbox(0.16, 0.05, 0.03, 0.012), 'metal', on(CREW_DOOR - 0.25, 1.0, 0.012), INK.steel);
      for (const e of [-1, 1]) parts.add(rod(0.015, 1.15), 'metal', on(CREW_DOOR + e * 0.5, 0.85, 0.055), INK.steel);
      parts.add(rbox(0.2, 0.12, 0.09, 0.03), 'matt', on(6.55, 2.5, -0.01), INK.black); // side camera
    }
  }
}

function addRoof(parts, mid) {
  const end = mid ? 10.1 : 5.7;
  const length = end + 10.1;
  const centre = (end - 10.1) / 2;
  for (const z of [0.28, 0.56, 0.84]) for (const s of [1, -1]) parts.add(box(length, 0.022, 0.026), 'metal', T([centre, topAt(0, z, false) + 0.006, s * z]), INK.roof);
  // A low fairing down each edge hides the equipment from the platform.
  for (const s of [1, -1]) parts.add(hump(length - 0.4, 0.2, 0.16, 0.12, 0.03, 0.03), 'metal', T([centre, 2.96, s * 1.0]), INK.roof);

  // Two air-conditioning units, each with a pair of fans.
  for (const x of mid ? [-5, 5] : [-6.1, 2.5]) {
    parts.add(hump(4.1, 0.34, 1.78, 0.2, 0.1, 0.06), 'metal', T([x, H + 0.13, 0]), INK.roof);
    for (const fx of [-0.95, 0.95]) {
      parts.add(new THREE.CylinderGeometry(0.56, 0.6, 0.05, 28), 'metal', T([x + fx, H + 0.315, 0]), INK.roofDark);
      parts.add(new THREE.CylinderGeometry(0.5, 0.5, 0.01, 28), 'matt', T([x + fx, H + 0.345, 0]), INK.black);
      for (let i = 0; i < 4; i++) parts.add(box(1.02, 0.014, 0.022), 'metal', T([x + fx, H + 0.353, 0], [0, (i * Math.PI) / 4, 0]), INK.roof);
      parts.add(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 20), 'metal', T([x + fx, H + 0.355, 0]), INK.roof);
    }
    // Louvres along both flanks.
    for (const s of [1, -1]) for (let i = 0; i < 9; i++) parts.add(box(0.2, 0.15, 0.02), 'matt', T([x - 1.28 + i * 0.32, H + 0.12, s * 0.845], [-s * 0.29, 0, 0]), INK.black);
  }
  // Cable trunking between the units, and an aerial.
  parts.add(rbox(mid ? 5.6 : 4.2, 0.1, 0.34, 0.03), 'metal', T([mid ? 0 : -1.8, H + 0.05, 0]), INK.roofDark);
  parts.add(plate([[-0.16, 0], [0.16, 0], [0.05, 0.24], [-0.03, 0.24]], 0.05, 0.012), 'matt', T([mid ? 8.4 : 5.2, H, 0]), INK.black);
}

/* Equipment cases slung between the bogies, hung to one level line. */
function addUnderframe(parts) {
  for (const s of [1, -1]) parts.add(box(20.2, 0.13, 0.05), 'matt', T([0, -0.03, s * 1.3]), INK.black);
  const cases = [[-4.05, 1.5, 'plain'], [-2.1, 2.1, 'louvre'], [-0.1, 1.55, 'plain'], [1.75, 1.85, 'louvre'], [3.75, 1.85, 'plain']];
  for (const [x, w, type] of cases) {
    parts.add(rbox(w, 0.6, 2.5, 0.04), 'matt', T([x, -0.38, 0]), type === 'plain' ? INK.under : INK.underLight);
    for (const s of [1, -1]) {
      if (type === 'louvre') for (let i = 0; i < 6; i++) parts.add(box(w - 0.3, 0.03, 0.03), 'matt', T([x, -0.6 + i * 0.085, s * 1.255], [s * 0.6, 0, 0]), INK.black);
      else {
        parts.add(box(0.012, 0.5, 0.012), 'matt', T([x, -0.38, s * 1.252]), INK.black);
        for (const e of [-1, 1]) parts.add(rbox(0.05, 0.12, 0.03, 0.01), 'metal', T([x + e * 0.1, -0.38, s * 1.26]), INK.roofDark);
      }
    }
  }
  // Air reservoirs across the car, either side of the cases.
  for (const x of [-5.15, 5.1]) for (const y of [-0.3, -0.56]) parts.add(rod(0.12, 2.1, 18), 'matt', T([x, y + 0.02, 0], [Math.PI / 2, 0, 0]), INK.frame);
}

function addCab(parts) {
  // The destination board, laid into the windscreen so it reads square from the front.
  const [x0, x1, w] = [8.06, 8.48, 1.72];
  const board = new THREE.PlaneGeometry(1, 1, 12, 4);
  const p = board.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = x1 + (x0 - x1) * (p.getY(i) + 0.5);
    const z = -p.getX(i) * w;
    p.setXYZ(i, x, topAt(x, z) + 0.012, z);
  }
  board.computeVertexNormals();
  parts.add(board, 'sign');

  // Wipers parked at the foot of the windscreen, raked inwards as they rise.
  const on = (x, z) => new THREE.Vector3(x, topAt(x, z) + 0.022, z);
  for (const s of [1, -1]) {
    const a = on(NOSE.brow - 0.28, s * 0.74);
    const b = on(NOSE.brow - 0.86, s * 0.1);
    const along = b.clone().sub(a);
    const length = along.length();
    along.normalize();
    const up = new THREE.Vector3(0, 1, 0).addScaledVector(along, -along.y).normalize();
    const side = new THREE.Vector3().crossVectors(up, along);
    const frame = new THREE.Matrix4().makeBasis(side, up, along).setPosition(a.clone().add(b).multiplyScalar(0.5));
    parts.add(rbox(0.03, 0.03, length, 0.01), 'matt', frame, INK.underLight);
    parts.add(rod(0.05, 0.05, 16), 'matt', T([a.x, a.y, a.z]), INK.underLight);
  }
}

/* The bellows between two cars, centred on x. */
function addGangway(parts, x) {
  const outline = [];
  const [w, h, r] = [1.3, 1.34, 0.34];
  const corner = (cx, cy, from) => {
    for (let i = 0; i <= 6; i++) {
      const a = from + (i / 6) * (Math.PI / 2);
      outline.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  };
  corner(w - r, h - r, 0);
  corner(-(w - r), h - r, Math.PI / 2);
  corner(-(w - r), -(h - r), Math.PI);
  corner(w - r, -(h - r), Math.PI * 1.5);

  const folds = 15;
  const pos = [];
  const index = [];
  const n = outline.length;
  for (let i = 0; i < folds; i++) {
    const k = i % 2 ? 0.94 : 1;
    for (const [z, y] of outline) pos.push((i / (folds - 1) - 0.5) * (GAP + 0.06), FLOOR + 1.47 + y * k, z * k);
    if (!i) continue;
    for (let j = 0; j < n; j++) {
      const [a, b] = [(i - 1) * n + j, (i - 1) * n + ((j + 1) % n)];
      index.push(a, a + n, b, b, a + n, b + n);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  parts.add(flat, 'matt', T([x, 0, 0]), INK.rubber);
  parts.add(rbox(GAP + 0.3, 0.14, 0.3, 0.03), 'matt', T([x, 0.72, 0]), INK.frame); // coupler
}

/* A two-axle bogie centred on x: fish-bellied side frames, axle boxes on
   chevron springs, air springs under the car, motors and collector shoes. */
function addBogie(parts, x) {
  const at = (p, r) => T([x + p[0], p[1], p[2]], r);
  const sideFrame = plate([[-1.66, 0.53], [-1.66, 0.68], [-1.2, 0.76], [-0.6, 0.62], [0.6, 0.62], [1.2, 0.76], [1.66, 0.68], [1.66, 0.53], [1.18, 0.56], [0.66, 0.38], [-0.66, 0.38], [-1.18, 0.56]], 0.17);
  const airSpring = new THREE.LatheGeometry([[0, 0], [0.22, 0], [0.29, 0.05], [0.24, 0.1], [0.29, 0.15], [0.24, 0.2], [0, 0.2]].map(([r, y]) => new THREE.Vector2(r, y)), 24);
  for (const z of [-1.02, 1.02]) {
    const s = Math.sign(z);
    parts.add(sideFrame, 'matt', at([0, 0, z]), INK.frame);
    parts.add(airSpring, 'matt', at([0, 0.64, z * 0.96]), INK.rubber);
    for (const ax of AXLES) {
      parts.add(rbox(0.3, 0.27, 0.24, 0.05), 'matt', at([ax, WHEEL_R, z + s * 0.02]), INK.underLight);
      parts.add(rod(0.1, 0.05, 20), 'metal', at([ax, WHEEL_R, z + s * 0.155], [Math.PI / 2, 0, 0]), INK.steel);
      for (const e of [-1, 1]) parts.add(rbox(0.09, 0.3, 0.2, 0.025), 'matt', at([ax + e * 0.22, WHEEL_R + 0.13, z], [0, 0, e * 0.3]), INK.rubber);
    }
    // Damper, and the shoe that rides the third rail.
    parts.add(rod(0.035, 0.52), 'matt', at([0.36, 0.86, z + s * 0.12], [0, 0, 1.15]), INK.underLight);
    parts.add(rbox(0.5, 0.07, 0.08, 0.02), 'matt', at([0, 0.33, z + s * 0.19]), INK.black);
    parts.add(rbox(0.3, 0.04, 0.22, 0.015), 'metal', at([0, 0.27, z + s * 0.36]), INK.steel);
  }
  for (const tx of [-0.36, 0.36]) parts.add(rbox(0.24, 0.22, 1.9, 0.04), 'matt', at([tx, 0.52, 0]), INK.frame);
  for (const e of [-1, 1]) parts.add(rod(0.23, 0.72, 20), 'matt', at([e * 0.66, 0.45, e * 0.22], [Math.PI / 2, 0, 0]), INK.under);
}

/* One axle with its wheels, discs and hubs, centred on the origin and turning about z. */
function wheelset() {
  const parts = new Parts();
  // Wheel section from the hub outwards, as [radius, distance from the wheel's middle towards the outside].
  const section = [[0.09, 0.09], [0.12, 0.045], [0.32, 0.03], [0.345, 0.062], [0.425, 0.066], [0.43, -0.03], [0.462, -0.05], [0.462, -0.068], [0.35, -0.07]];
  const wheel = new THREE.LatheGeometry(section.map(([r, y]) => new THREE.Vector2(r, y)), 32);
  for (const s of [1, -1]) {
    const turn = [s * (Math.PI / 2), 0, 0];
    parts.add(wheel, 'metal', T([0, 0, s * GAUGE], turn), INK.tread);
    parts.add(rod(0.075, 0.03, 18), 'metal', T([0, 0, s * (GAUGE + 0.1)], turn), INK.roofDark);
    // Lightening holes, so a turning wheel reads as turning.
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      parts.add(rod(0.042, 0.012, 8), 'metal', T([Math.cos(a) * 0.22, Math.sin(a) * 0.22, s * (GAUGE + 0.041)], turn), INK.black);
    }
    parts.add(rod(0.29, 0.05, 18), 'metal', T([0, 0, s * 0.42], [Math.PI / 2, 0, 0]), INK.frame);
  }
  parts.add(rod(0.085, 1.9, 10), 'metal', T([0, 0, 0], [Math.PI / 2, 0, 0]), INK.frame);
  return parts.merged().metal;
}

/* One door leaf, facing +z about its own middle. */
function doorLeaf() {
  const parts = new Parts();
  const [w, h] = [DOORS.half - 0.006, DOORS.y1 - DOORS.y0 + 0.02];
  parts.add(rbox(w, h, 0.04, 0.014), 'leaf');
  // Far enough apart that the depth buffer can tell them from each other at 100 m.
  parts.add(pane(0.5, 1.12, 0.1), 'matt', T([0, 0.36, 0.023]), INK.black);
  parts.add(pane(0.44, 1.06, 0.08), 'glass', T([0, 0.36, 0.03]));
  for (const e of [-1, 1]) parts.add(box(0.016, h, 0.044), 'matt', T([(e * w) / 2, 0, 0]), INK.rubber);
  return parts.merged();
}

export function buildTrainKit() {
  const parts = new Parts();
  const leaves = [];
  const axles = [];
  const shells = { cab: loftShell(true), mid: loftShell(false) };

  for (let kind = 0; kind < 3; kind++) {
    const cx = -L / 2 - kind * (L + GAP);
    const at = T([cx, FLOOR, 0], [0, kind === 2 ? Math.PI : 0, 0]);
    parts.place(at, kind);
    parts.add(kind === 1 ? shells.mid : shells.cab, 'paint');
    addSides(parts, leaves, kind, cx);
    addRoof(parts, kind === 1);
    addUnderframe(parts);
    if (kind !== 1) addCab(parts);
    parts.place(new THREE.Matrix4(), 1);
    for (const b of BOGIES) {
      addBogie(parts, cx + b);
      for (const a of AXLES) axles.push(cx + b + a);
    }
    if (kind) addGangway(parts, cx + L / 2 + GAP / 2);
  }
  Object.values(shells).forEach((g) => g.dispose());

  // Where the lamps are and which way they face, for their halos.
  const h = 0.02;
  const p = faceAt(LAMP.z, LAMP.y);
  const normal = faceAt(LAMP.z + h, LAMP.y).sub(p).cross(faceAt(LAMP.z, LAMP.y + h).sub(p)).normalize();
  if (normal.x < 0) normal.negate();
  return { fixed: parts.merged(), leaf: doorLeaf(), wheels: wheelset(), leaves, axles, lamp: { position: p, normal } };
}

const DRAWN = { paint: { cast: true, receive: true }, matt: { cast: true, receive: true }, metal: { cast: true, receive: true }, glass: {}, doorway: {}, sign: {} };

export class Train {
  constructor(kit, materials, city) {
    this.group = new THREE.Group();
    this.kit = kit;
    this.city = city;
    const own = materials[city];
    const pick = (name) => own[name] ?? materials[name];

    for (const [name, geometry] of Object.entries(kit.fixed)) {
      const mesh = new THREE.Mesh(geometry, pick(name));
      mesh.castShadow = Boolean(DRAWN[name].cast);
      mesh.receiveShadow = Boolean(DRAWN[name].receive);
      this.group.add(mesh);
    }

    const info = new Float32Array(kit.leaves.flatMap((l) => [l.cx, l.facing, l.kind]));
    this.leaves = Object.entries(kit.leaf).map(([name, geometry]) => {
      const g = geometry.clone();
      g.setAttribute('leaf', new THREE.InstancedBufferAttribute(info, 3));
      const mesh = new THREE.InstancedMesh(g, pick(name), kit.leaves.length);
      mesh.receiveShadow = name === 'leaf';
      this.group.add(mesh);
      return mesh;
    });
    this.wheels = new THREE.InstancedMesh(kit.wheels, materials.metal, kit.axles.length);
    this.wheels.receiveShadow = true;
    this.group.add(this.wheels);

    // Halos sit just off each lamp; MetroScene fades them as the lamp turns away.
    this.halos = [];
    const { position: p, normal: n } = kit.lamp;
    for (const s of [1, -1]) {
      const sprite = new THREE.Sprite(materials.halo.clone());
      sprite.renderOrder = 3;
      sprite.position.set(-L / 2 + p.x + n.x * 0.1, FLOOR + p.y + n.y * 0.1, s * (p.z + n.z * 0.1));
      this.group.add(sprite);
      this.halos.push({ sprite, normal: new THREE.Vector3(n.x, n.y, s * n.z) });
    }
    this.setDoors(0);
    this.turnWheels(0);
    [...this.leaves, this.wheels].forEach((m) => m.computeBoundingSphere());
  }

  setDoors(open) {
    if (open === this.doors) return;
    this.doors = open;
    this.kit.leaves.forEach((l, i) => {
      const m = T([l.x + l.slide * open, l.y, l.z], [0, l.turn, 0]);
      for (const mesh of this.leaves) mesh.setMatrixAt(i, m);
    });
    for (const mesh of this.leaves) mesh.instanceMatrix.needsUpdate = true;
  }

  turnWheels(metres) {
    const angle = -metres / WHEEL_R;
    this.kit.axles.forEach((x, i) => this.wheels.setMatrixAt(i, T([x, WHEEL_R, 0], [0, 0, angle])));
    this.wheels.instanceMatrix.needsUpdate = true;
  }

  /* A downloaded model in place of the built one. */
  replaceWith(object) {
    for (const child of this.group.children) child.visible = false;
    this.halos = [];
    this.group.add(object);
  }
}
