import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { facade, stationSign } from './textures.js';

/* Everything that is not the train, in metres. Track A (the train) runs along
   z = 0, track B along z = 4.2; the station platforms sit on the -z side. */

export const STATIONS = [
  { x: -36, name: 'CIVIC SQUARE', sub: 'Platform 1 · Towards the scorecard' },
  { x: 474, name: 'TERMINUS', sub: 'End of the line · All change' },
];
const SPAN = [-420, 980];
const GROUND_Y = -14;

function merged(list, mat, { cast = false, receive = true } = {}) {
  const mesh = new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), mat);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

function boxAt(w, h, d, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}

export function createWorldMaterials() {
  const f = facade();
  return {
    concrete: new THREE.MeshStandardMaterial({ color: 0xc5c9cf, roughness: 0.93 }),
    concreteDark: new THREE.MeshStandardMaterial({ color: 0xaab0b8, roughness: 0.95 }),
    rail: new THREE.MeshStandardMaterial({ color: 0x9aa1ab, metalness: 0.9, roughness: 0.35 }),
    sleeper: new THREE.MeshStandardMaterial({ color: 0x8d9299, roughness: 0.9 }),
    ballast: new THREE.MeshStandardMaterial({ color: 0x777c84, roughness: 1 }),
    thirdRail: new THREE.MeshStandardMaterial({ color: 0xd9b34a, roughness: 0.6 }),
    ground: new THREE.MeshStandardMaterial({ color: 0xe4e6e2, roughness: 1 }),
    building: new THREE.MeshStandardMaterial({ color: 0xeceae4, map: f.map, emissive: 0xffffff, emissiveMap: f.emissive, emissiveIntensity: 0, roughness: 0.9 }),
    platform: new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.85 }),
    tactile: new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.7 }),
    canopy: new THREE.MeshStandardMaterial({ color: 0xf3f4f6, metalness: 0.2, roughness: 0.5 }),
    column: new THREE.MeshStandardMaterial({ color: 0x3b4250, metalness: 0.6, roughness: 0.4 }),
    canopyLight: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6e0, emissiveIntensity: 1.4 }),
    signs: STATIONS.map((s) => new THREE.MeshStandardMaterial({ map: stationSign(s.name, s.sub), emissive: 0xffffff, emissiveMap: stationSign(s.name, s.sub), emissiveIntensity: 0.35, roughness: 0.5 })),
  };
}

function buildViaduct(m) {
  const group = new THREE.Group();
  const [x0, x1] = SPAN;
  const len = x1 - x0;
  const cx = (x0 + x1) / 2;

  const deck = [boxAt(len, 1.6, 9.6, cx, -0.8, 2.1)];
  const parapet = [boxAt(len, 1.05, 0.25, cx, 0.5, -2.7), boxAt(len, 1.05, 0.25, cx, 0.5, 6.9)];
  const girder = [boxAt(len, 1.6, 5.5, cx, -2.4, 2.1)];
  const piers = [];
  for (let x = x0; x <= x1; x += 30) {
    piers.push(boxAt(2.4, 1.3, 8.2, x, -3.8, 2.1));
    piers.push(boxAt(2.2, -GROUND_Y - 4.4, 2.2, x, (GROUND_Y - 4.4) / 2, 2.1));
  }
  group.add(merged(deck, m.concrete), merged(parapet, m.concrete), merged(girder, m.concreteDark), merged(piers, m.concreteDark));

  const ballast = [];
  const rails = [];
  for (const tz of [0, 4.2]) {
    ballast.push(boxAt(len, 0.12, 3.0, cx, -0.04, tz));
    for (const s of [-1, 1]) rails.push(boxAt(len, 0.16, 0.075, cx, 0.2, tz + s * 0.7175));
  }
  group.add(merged(ballast, m.ballast), merged(rails, m.rail, { cast: true }));
  // Third rail on the outside of track A (Bengaluru-style traction supply).
  group.add(merged([boxAt(len, 0.09, 0.16, cx, 0.24, 1.55)], m.thirdRail));

  // Sleepers, instanced.
  const step = 0.65;
  const n = Math.floor(len / step);
  const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.14, 2.5), m.sleeper, n * 2);
  const mx = new THREE.Matrix4();
  let i = 0;
  for (const tz of [0, 4.2]) {
    for (let k = 0; k < n; k++) {
      mx.makeTranslation(x0 + k * step, 0.07, tz);
      sleepers.setMatrixAt(i++, mx);
    }
  }
  sleepers.receiveShadow = true;
  group.add(sleepers);
  return group;
}

function buildStation(m, { x, signMat }) {
  const group = new THREE.Group();
  const len = 78;
  const pz = -1.7;
  const depth = 6.2;
  group.add(merged([boxAt(len, 1.6, depth, x, 0.55, pz - depth / 2), boxAt(len, 0.8, 9, x, -0.4, pz - depth / 2)], m.platform));
  group.add(merged([boxAt(len, 0.012, 0.6, x, 1.36, pz - 0.45)], m.tactile));

  const cols = [];
  const lights = [];
  for (let cxp = x - len / 2 + 4; cxp <= x + len / 2 - 4; cxp += 9.5) {
    const c = new THREE.CylinderGeometry(0.16, 0.2, 6.2, 12);
    c.translate(cxp, 4.25, pz - depth + 0.6);
    cols.push(c);
  }
  // Cantilevered canopy over the platform and track A.
  const canopy = [boxAt(len + 4, 0.3, 11.5, x, 7.45, pz - depth / 2 + 1.5), boxAt(len + 4, 0.9, 0.3, x, 7.0, 2.4)];
  for (let lx = x - len / 2; lx <= x + len / 2; lx += 6) lights.push(boxAt(4.2, 0.04, 0.22, lx + 3, 7.28, pz - 1.6));
  group.add(merged(cols, m.column, { cast: true }), merged(canopy, m.canopy, { cast: true }), merged(lights, m.canopyLight, { receive: false }));

  // Hanging name boards, facing the track (+z).
  for (const sx of [x - 20, x + 14]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), signMat);
    sign.position.set(sx, 5.2, pz - 0.9);
    group.add(sign);
    group.add(merged([boxAt(0.05, 1.5, 0.05, sx - 2.5, 6.4, pz - 0.92), boxAt(0.05, 1.5, 0.05, sx + 2.5, 6.4, pz - 0.92)], m.column));
  }
  // Benches.
  group.add(merged([-25, -8, 9, 26].map((bx) => boxAt(2.4, 0.45, 0.6, x + bx, 1.58, pz - depth + 1.4)), m.column));
  return group;
}

/* Deterministic city blocks on both sides, fading into fog. */
function buildCity(m) {
  let s = 99;
  const r = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const count = 220;
  const city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m.building, count);
  const mx = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  let i = 0;
  while (i < count) {
    const x = SPAN[0] + r() * (SPAN[1] - SPAN[0]);
    const side = r() > 0.5 ? 1 : -1;
    const z = 2.1 + side * (55 + r() * 170);
    const w = 12 + r() * 20;
    const d = 12 + r() * 20;
    const h = 8 + r() * r() * 46;
    mx.compose(new THREE.Vector3(x, GROUND_Y + h / 2, z), q, new THREE.Vector3(w, h, d));
    city.setMatrixAt(i++, mx);
  }
  city.receiveShadow = true;
  return city;
}

export function buildWorld(m) {
  const group = new THREE.Group();
  group.add(buildViaduct(m));
  STATIONS.forEach((st, i) => group.add(buildStation(m, { x: st.x, signMat: m.signs[i] })));
  group.add(buildCity(m));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 1200), m.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(280, GROUND_Y, 0);
  ground.receiveShadow = true;
  group.add(ground);
  return group;
}
