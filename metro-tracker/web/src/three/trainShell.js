import * as THREE from 'three';

/* The car body: one smooth lofted shell per car, modelled in metres.

   A cross-section (flat floor, rounded corners, upright sides, rounded shoulders,
   cambered roof) is swept along the car. On cab cars it is sculpted into an
   aerodynamic nose: the roof rolls into a long raked windscreen, a skirt drops
   to cover the coupler, and a rounded face closes the front.

   Every vertex carries livery coordinates. U is metres along the car; across
   the face it keeps counting metres travelled inwards from the face's edge.
   V is the fraction of the way round from the floor centre to the roof centre,
   the same on both sides, so the livery is always symmetrical. */

export const CAR = { L: 21, W: 2.88, H: 3.0, GAP: 0.6, FLOOR: 1.1, WHEEL_R: 0.43 };
const { L, W, H } = CAR;
const CAP_END = 0.2; // rounding at coupled ends

// The nose, in car metres; the tip is at L / 2.
export const NOSE = {
  start: 5.4, // rings begin to change here; the roof roll becomes visible near 6.3
  brow: 9.75, // the windscreen line reaches the face here
  tip: L / 2,
  rake: Math.tan((36 * Math.PI) / 180), // windscreen slope
  browY: 1.35,
  skirtY: -0.55, // the front skirt drops below the body to hide the coupler
  faceY: 0.4, // height of the most-forward point
  roll: 0.4, // softness of the roof-to-windscreen roll
  flat: 3, // superellipse exponent of the face; higher is flatter
};

// The livery texture covers U from u0 to u1; everything behind u0 repeats its first column.
export const LIVERY = { u0: 4.6, u1: NOSE.brow + 1.75 };

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => {
  const c = clamp01(v);
  return c * c * (3 - 2 * c);
};
// Follows the lower of a and b, rounding the corner where they cross.
const smin = (a, b, k) => Math.min(a, b) - k * Math.log1p(Math.exp(-Math.abs(a - b) / k));

const rawRoof = (x) => smin(H, NOSE.browY + (NOSE.brow - x) * NOSE.rake, NOSE.roll);
const roofDrop0 = H - rawRoof(NOSE.start);
/* Centre-line height of a cab car's roof: level, then rolling into the windscreen. */
export const roofLine = (x) => (x <= NOSE.start ? H : rawRoof(x) + roofDrop0 * (1 - smooth((x - NOSE.start) / 1.2)));

const BODY = { a: W / 2, y0: 0, y1: H, rb: 0.25, rz: 0.6, ry: 0.52, arch: 0.08 };

/* Cross-section parameters at x, before any end scaling. */
function shapeAt(x, cab) {
  if (!cab || x <= NOSE.start) return BODY;
  const s = smooth((x - 6.4) / (NOSE.brow - 6.4));
  const y0 = NOSE.skirtY * smooth((x - 9.05) / 0.55);
  const y1 = roofLine(x);
  return {
    a: (W / 2) * (1 - 0.12 * smooth((x - 6.6) / (NOSE.brow - 6.6))),
    y0,
    y1,
    rb: 0.25 + 0.15 * s,
    rz: 0.6 + 0.25 * s,
    ry: 0.52 + 0.28 * s,
    arch: (0.08 * (y1 - y0)) / H,
  };
}

/* Right half of a cross-section, floor centre → roof centre, as [z, y]. Fixed
   sample counts per segment give every ring the same number of vertices. */
const SEG = { floor: 4, lower: 5, wall: 6, shoulder: 14, roof: 8 };
function halfOutline({ a, y0, y1, rb, rz, ry, arch }) {
  const pts = [];
  const ys = y1 - arch; // top of the shoulder
  for (let i = 0; i < SEG.floor; i++) pts.push([((a - rb) * i) / SEG.floor, y0]);
  for (let i = 0; i < SEG.lower; i++) {
    const t = (i / SEG.lower) * (Math.PI / 2);
    pts.push([a - rb + rb * Math.sin(t), y0 + rb - rb * Math.cos(t)]);
  }
  for (let i = 0; i < SEG.wall; i++) pts.push([a, y0 + rb + ((ys - ry - y0 - rb) * i) / SEG.wall]);
  for (let i = 0; i < SEG.shoulder; i++) {
    const t = (i / SEG.shoulder) * (Math.PI / 2);
    pts.push([a - rz + rz * Math.cos(t), ys - ry + ry * Math.sin(t)]);
  }
  const zr = a - rz;
  for (let i = 0; i <= SEG.roof; i++) {
    const z = zr * (1 - i / SEG.roof);
    pts.push([z, ys + arch * (1 - (z / zr) ** 2)]);
  }
  return pts;
}
/* Height of a cab car's upper surface at (x, z), for parts that sit on the
   windscreen. Valid behind the face (x <= NOSE.brow). */
export function topAt(x, z) {
  const half = halfOutline(shapeAt(x, true));
  const az = Math.abs(z);
  for (let i = half.length - 1; i > 0; i--) {
    const [z0, y0] = half[i];
    const [z1, y1] = half[i - 1];
    if (az >= z0 && az <= z1 && z1 > z0) return y0 + ((az - z0) / (z1 - z0)) * (y1 - y0);
  }
  return half[half.length - 1][1];
}

const HALF_N = SEG.floor + SEG.lower + SEG.wall + SEG.shoulder + SEG.roof + 1;
const RING_N = 2 * HALF_N - 2;

function arcFractions(half) {
  const len = [0];
  for (let i = 1; i < half.length; i++) len.push(len[i - 1] + Math.hypot(half[i][0] - half[i - 1][0], half[i][1] - half[i - 1][1]));
  const total = len[len.length - 1];
  return { v: len.map((d) => d / total), total };
}

const BODY_HALF = halfOutline(BODY);
const BODY_ARC = arcFractions(BODY_HALF);
/* V of a height on the upright side of a plain car. */
export function bodyV(y) {
  const w0 = SEG.floor + SEG.lower;
  const w1 = w0 + SEG.wall;
  const [, ya] = BODY_HALF[w0];
  const [, yb] = BODY_HALF[w1];
  const t = (y - ya) / (yb - ya);
  return BODY_ARC.v[w0] + t * (BODY_ARC.v[w1] - BODY_ARC.v[w0]);
}
export const FLOOR_V = BODY_ARC.v[SEG.floor];
export const HALF_PERIMETER = BODY_ARC.total;

/* Rings at a coupled end: a rounded edge, then a slightly domed face closed to a point. */
function endRings(xEnd, dir) {
  const out = [];
  for (const u of [0, 0.3, 0.55, 0.75, 0.88, 0.96, 1]) {
    out.push({ x: xEnd - dir * CAP_END * (1 - u), k: 1 - 0.22 * (1 - Math.sqrt(1 - u * u)), cy: H / 2 });
  }
  for (const k of [0.62, 0.44, 0.26, 0.1, 0]) out.push({ x: xEnd + dir * 0.015 * (1 - (k / 0.78) ** 2), k, cy: H / 2 });
  return out;
}

function slices(cab) {
  const out = endRings(-L / 2, -1).reverse();
  const bodyEnd = cab ? NOSE.start : L / 2 - CAP_END;
  for (let x = -L / 2 + CAP_END + 0.5; x < bodyEnd - 0.05; x += 0.5) out.push({ x, k: 1 });
  if (!cab) return [...out, ...endRings(L / 2, 1)];
  for (let x = NOSE.start; x < NOSE.brow - 0.01; x += 0.08) out.push({ x, k: 1 });
  // The face: a superellipse that closes the nose onto its tip.
  const n = 28;
  for (let i = 0; i <= n; i++) {
    const p = (i / n) * (Math.PI / 2);
    const e = 2 / NOSE.flat;
    out.push({ x: NOSE.brow + (NOSE.tip - NOSE.brow) * Math.sin(p) ** e, k: i === n ? 0 : Math.cos(p) ** e, cy: NOSE.faceY, face: true });
  }
  return out;
}

/* One car shell as an indexed geometry, plus a lookup from livery (U, V) to the
   surface point there, used to place lamps and glows. */
export function loftShell(cab) {
  const xs = slices(cab);
  const span = LIVERY.u1 - LIVERY.u0;
  const pos = [];
  const uv = [];
  const meta = []; // [U, V, side] per vertex
  let prev = null;
  let travelled = null;

  for (const sl of xs) {
    const half = halfOutline(shapeAt(sl.x, cab));
    const { v } = arcFractions(half);
    const cy = sl.cy ?? H / 2;
    const ring = [];
    for (let i = 0; i < HALF_N; i++) ring.push([half[i][0], half[i][1], v[i], 1]);
    for (let i = HALF_N - 2; i >= 1; i--) ring.push([-half[i][0], half[i][1], v[i], -1]);

    const pts = ring.map(([z, y]) => [sl.x, cy + (y - cy) * sl.k, z * sl.k]);
    if (sl.face) {
      if (!travelled) travelled = new Array(RING_N).fill(0);
      else pts.forEach((p, j) => (travelled[j] += Math.hypot(p[0] - prev[j][0], p[1] - prev[j][1], p[2] - prev[j][2])));
    }
    pts.forEach((p, j) => {
      const U = !cab ? LIVERY.u0 : sl.face ? NOSE.brow + travelled[j] : sl.x;
      pos.push(...p);
      uv.push((U - LIVERY.u0) / span, ring[j][2]);
      meta.push([U, ring[j][2], ring[j][3]]);
    });
    prev = pts;
  }

  const index = [];
  for (let r = 0; r < xs.length - 1; r++) {
    for (let j = 0; j < RING_N; j++) {
      const j1 = (j + 1) % RING_N;
      const a = r * RING_N + j;
      const b = r * RING_N + j1;
      const c = (r + 1) * RING_N + j1;
      const d = (r + 1) * RING_N + j;
      index.push(a, b, c, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();

  // Make sure normals face outwards: a mid-height vertex on the +z side should point +z.
  const n = geo.attributes.normal;
  const probe = Math.floor(xs.length / 2) * RING_N + SEG.floor + SEG.lower + 3;
  if (n.getZ(probe) < 0) {
    const idx = geo.index.array;
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  }
  // Points where a ring closes get one clean normal along the car.
  xs.forEach((sl, r) => {
    if (sl.k !== 0) return;
    const dir = Math.sign(sl.x) || 1;
    for (let j = 0; j < RING_N; j++) n.setXYZ(r * RING_N + j, dir, 0, 0);
  });

  const pointAt = (U, V) => {
    let best = -1;
    let bestD = Infinity;
    meta.forEach(([u, v, side], i) => {
      if (side < 0) return;
      const d = (u - U) ** 2 + ((v - V) * HALF_PERIMETER) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    const p = geo.attributes.position;
    return {
      position: new THREE.Vector3(p.getX(best), p.getY(best), p.getZ(best)),
      normal: new THREE.Vector3(n.getX(best), n.getY(best), n.getZ(best)),
    };
  };

  return { geometry: geo, pointAt };
}
