import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* The stage the train rides on, in metres: no room, just a track on the page's
   own colour. A glossy black channel holds the sleepers, rails and third rail;
   a shadow catcher under it lets the train cast a soft shadow onto the page. (taste-skill-ignore: 3D lighting) */

const SPAN = [-320, 900];
const LEN = SPAN[1] - SPAN[0];
const CX = (SPAN[0] + SPAN[1]) / 2;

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
    shadow: new THREE.ShadowMaterial({ color: 0x02040c, opacity: 0.55 }),
    channel: new THREE.MeshPhysicalMaterial({ color: 0x080a12, roughness: 0.22, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 }),
    rail: new THREE.MeshStandardMaterial({ color: 0xb8bec7, metalness: 1, roughness: 0.18 }),
    sleeper: new THREE.MeshStandardMaterial({ color: 0x1b1f27, roughness: 0.7 }),
    thirdRail: new THREE.MeshStandardMaterial({ color: 0x3a3f49, metalness: 0.6, roughness: 0.4 }),
  };
}

export function buildStudio(m) {
  const group = new THREE.Group();
  const catcher = plane(LEN, 80, m.shadow, { pos: [CX, 0, 0], rot: [-Math.PI / 2, 0, 0] });
  catcher.receiveShadow = true;
  group.add(catcher);

  const channel = plane(LEN, 3.6, m.channel, { pos: [CX, 0.01, 0], rot: [-Math.PI / 2, 0, 0] });
  channel.receiveShadow = true;
  group.add(channel);
  const rails = [];
  for (const s of [-1, 1]) {
    const r = new THREE.BoxGeometry(LEN, 0.16, 0.075);
    r.translate(CX, 0.2, s * 0.7175);
    rails.push(r);
  }
  group.add(merged(rails, m.rail, { cast: true }));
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
  sleepers.receiveShadow = true;
  group.add(sleepers);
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
