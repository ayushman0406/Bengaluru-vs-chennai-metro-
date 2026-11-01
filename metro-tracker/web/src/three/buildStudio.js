import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { stationSign } from './textures.js';

/* The showroom the train rides through, in metres: a glossy reflective floor,
   a black track channel, white walls with light coves, a dark ceiling with a
   spotlight grid, and rounded portals that frame the train as it passes.
   Walls and ceiling are single-sided (facing in), so an outside camera sees
   straight into the room for the high shots. */

export const STATIONS = [
  { x: -78, name: 'CIVIC SQUARE', sub: 'Platform 1 · Towards the scorecard' },
  { x: 524, name: 'TERMINUS', sub: 'End of the line · All change' },
];
const SPAN = [-320, 900];
const LEN = SPAN[1] - SPAN[0];
const CX = (SPAN[0] + SPAN[1]) / 2;
const WALL_Z = 42;
const CEIL_Y = 16;

function plane(w, h, mat, { pos, rot = [0, 0, 0] }) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(...pos);
  m.rotation.set(...rot);
  return m;
}

function merged(list, mat, { cast = false, receive = false } = {}) {
  const mesh = new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), mat);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

export function createStudioMaterials() {
  return {
    floorGloss: new THREE.MeshPhysicalMaterial({ color: 0xf4f5f7, roughness: 0.25, metalness: 0, transparent: true, opacity: 0.7, clearcoat: 1, clearcoatRoughness: 0.15 }),
    channel: new THREE.MeshPhysicalMaterial({ color: 0x0b0d12, roughness: 0.18, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }),
    rail: new THREE.MeshStandardMaterial({ color: 0xb8bec7, metalness: 1, roughness: 0.18 }),
    sleeper: new THREE.MeshStandardMaterial({ color: 0x1b1f27, roughness: 0.7 }),
    thirdRail: new THREE.MeshStandardMaterial({ color: 0x3a3f49, metalness: 0.6, roughness: 0.4 }),
    wall: new THREE.MeshStandardMaterial({ color: 0xeef0f3, roughness: 0.92 }),
    cove: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2.2 }),
    ceiling: new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.9 }),
    spot: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6e8, emissiveIntensity: 3 }),
    portal: new THREE.MeshPhysicalMaterial({ color: 0xf6f7f9, roughness: 0.35, clearcoat: 0.6 }),
    portalLight: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2.4 }),
    signs: STATIONS.map((s) => {
      const t = stationSign(s.name, s.sub);
      return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.45, roughness: 0.4 });
    }),
  };
}

function buildFloor(m, { reflective }) {
  const group = new THREE.Group();
  if (reflective) {
    // A true mirror under a frosted gloss layer reads as a polished showroom floor.
    const mirror = new Reflector(new THREE.PlaneGeometry(LEN, 2 * WALL_Z), {
      color: 0x9aa0a8,
      textureWidth: 1024,
      textureHeight: 1024,
      clipBias: 0.003,
    });
    mirror.rotation.x = -Math.PI / 2;
    mirror.position.set(CX, -0.02, 0);
    group.add(mirror);
  }
  const gloss = plane(LEN, 2 * WALL_Z, m.floorGloss, { pos: [CX, 0, 0], rot: [-Math.PI / 2, 0, 0] });
  gloss.receiveShadow = true;
  group.add(gloss);

  // Black glossy track channel with sleepers, rails and a third rail.
  group.add(plane(LEN, 3.6, m.channel, { pos: [CX, 0.01, 0], rot: [-Math.PI / 2, 0, 0] }));
  const rails = [];
  for (const s of [-1, 1]) {
    const r = new THREE.BoxGeometry(LEN, 0.16, 0.075);
    r.translate(CX, 0.2, s * 0.7175);
    rails.push(r);
  }
  const rail = merged(rails, m.rail, { cast: true });
  group.add(rail);
  const third = new THREE.BoxGeometry(LEN, 0.09, 0.16);
  third.translate(CX, 0.24, 1.55);
  group.add(merged([third], m.thirdRail));

  const step = 0.65;
  const n = Math.floor(LEN / step);
  const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.12, 2.5), m.sleeper, n);
  const mx = new THREE.Matrix4();
  for (let k = 0; k < n; k++) {
    mx.makeTranslation(SPAN[0] + k * step, 0.07, 0);
    sleepers.setMatrixAt(k, mx);
  }
  group.add(sleepers);
  return group;
}

function buildRoom(m) {
  const group = new THREE.Group();
  for (const s of [1, -1]) {
    // Wall faces the track; coves are long glowing strips just in front of it.
    const rot = [0, s === 1 ? Math.PI : 0, 0];
    group.add(plane(LEN, CEIL_Y, m.wall, { pos: [CX, CEIL_Y / 2, s * WALL_Z], rot }));
    for (const y of [3.4, 7.2, 11.5]) group.add(plane(LEN, 0.22, m.cove, { pos: [CX, y, s * (WALL_Z - 0.05)], rot }));
  }
  group.add(plane(LEN, 2 * WALL_Z, m.ceiling, { pos: [CX, CEIL_Y, 0], rot: [Math.PI / 2, 0, 0] }));

  // Spotlight grid, facing down.
  const xs = [];
  for (let x = SPAN[0]; x <= SPAN[1]; x += 7) xs.push(x);
  const zs = [-30, -18, -8, 8, 18, 30];
  const spots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.28, 20), m.spot, xs.length * zs.length);
  const mx = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
  let i = 0;
  for (const x of xs) for (const z of zs) spots.setMatrixAt(i++, mx.compose(new THREE.Vector3(x, CEIL_Y - 0.02, z), q, new THREE.Vector3(1, 1, 1)));
  group.add(spots);
  return group;
}

/* Rounded portal frames spanning the track, each with a glowing inner edge. */
function buildPortals(m) {
  const shape = new THREE.Shape();
  shape.moveTo(-8, 0);
  shape.lineTo(8, 0);
  shape.lineTo(8, 10);
  shape.lineTo(-8, 10);
  shape.lineTo(-8, 0);
  const hole = new THREE.Path();
  const w = 5.2;
  const h = 7.6;
  const r = 2.2;
  hole.moveTo(-w, 0);
  hole.lineTo(-w, h - r);
  hole.quadraticCurveTo(-w, h, -w + r, h);
  hole.lineTo(w - r, h);
  hole.quadraticCurveTo(w, h, w, h - r);
  hole.lineTo(w, 0);
  hole.lineTo(-w, 0);
  shape.holes.push(hole);
  const frame = new THREE.ExtrudeGeometry(shape, { depth: 2.4, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 4, curveSegments: 16 });
  frame.rotateY(Math.PI / 2);

  // A light line running round the inside of each opening.
  const edge = hole.getPoints(16).filter((p) => p.y > 0.01).map((p) => new THREE.Vector3(p.x * 0.985, p.y * 0.99, 0));
  const glow = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, false, 'catmullrom', 0.1), 160, 0.06, 6);
  glow.rotateY(Math.PI / 2);
  const frames = [];
  const glows = [];
  const xs = [STATIONS[0].x];
  for (let x = STATIONS[0].x + 110; x < STATIONS[1].x - 30; x += 110) xs.push(x);
  xs.push(STATIONS[1].x, STATIONS[1].x + 120);
  for (const x of xs) {
    const f = frame.clone();
    f.translate(x - 1.2, 0, 0);
    frames.push(f);
    const g = glow.clone();
    g.translate(x + 1.45, 0, 0);
    glows.push(g);
  }
  const group = new THREE.Group();
  group.add(merged(frames, m.portal, { cast: true, receive: true }), merged(glows, m.portalLight));

  // Station names on the face of their portals, towards the camera side.
  STATIONS.forEach((s, i) => {
    const sign = plane(7.5, 1.9, m.signs[i], { pos: [s.x + 1.45, 8.9, 0], rot: [0, Math.PI / 2, 0] });
    group.add(sign);
  });
  return group;
}

export function buildStudio(m, { reflective = true } = {}) {
  const group = new THREE.Group();
  group.add(buildFloor(m, { reflective }), buildRoom(m), buildPortals(m));
  return group;
}

/* A soft studio for reflections: long light strips over a pale room. */
export function studioEnvironment(renderer, dark) {
  // Unlit materials with HDR colours: the env scene has no lights of its own.
  const basic = (v, side = THREE.FrontSide) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(v), side });
  const scene = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(60, 22, 44), basic(dark ? 0.16 : 0.62, THREE.BackSide));
  room.position.y = 9;
  scene.add(room);
  const light = (w, h, d, x, y, z, v) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), basic(v));
    m.position.set(x, y, z);
    scene.add(m);
  };
  // Long overhead strips, wall coves and a big soft box: these become the
  // streaks of light that run along the polished body.
  for (const z of [-12, -5, 5, 12]) light(56, 0.3, 0.9, 0, 19.5, z, dark ? 8 : 9);
  for (const z of [-21.5, 21.5]) for (const y of [4, 9]) light(56, 0.45, 0.3, 0, y, z, dark ? 7 : 7);
  light(22, 0.3, 14, 0, 19.8, 0, dark ? 3 : 3.5);
  // Dark ceiling band and floor, as in a showroom.
  light(60, 0.2, 18, 0, 19.95, 0, dark ? 0.0 : 0.05);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 44), basic(dark ? 0.08 : 0.45));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.9;
  scene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(scene, 0.03).texture;
  pmrem.dispose();
  scene.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
  return tex;
}
