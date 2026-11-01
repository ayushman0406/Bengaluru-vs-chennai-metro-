import * as THREE from 'three';

/* A generic three-car metro set, built from primitives. No operator livery or
   logos: stainless body with one blue (Bengaluru) and one orange (Chennai) stripe. */

export const CAR = { length: 7, width: 1.4, height: 1.5, gap: 0.3, floor: 0.48 };
const BEVEL = 0.1;

function cabProfile(L, H) {
  const s = new THREE.Shape();
  s.moveTo(0.15, 0);
  s.lineTo(L - 0.38, 0);
  s.quadraticCurveTo(L, 0, L, 0.36);
  s.lineTo(L, 0.7);
  s.lineTo(L - 0.55, H - 0.08);
  s.quadraticCurveTo(L - 0.62, H, L - 0.78, H);
  s.lineTo(0.15, H);
  s.quadraticCurveTo(0, H, 0, H - 0.15);
  s.lineTo(0, 0.15);
  s.quadraticCurveTo(0, 0, 0.15, 0);
  return s;
}

function boxProfile(L, H) {
  const r = 0.15;
  const s = new THREE.Shape();
  s.moveTo(r, 0);
  s.lineTo(L - r, 0);
  s.quadraticCurveTo(L, 0, L, r);
  s.lineTo(L, H - r);
  s.quadraticCurveTo(L, H, L - r, H);
  s.lineTo(r, H);
  s.quadraticCurveTo(0, H, 0, H - r);
  s.lineTo(0, r);
  s.quadraticCurveTo(0, 0, r, 0);
  return s;
}

function extrudeBody(shape) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: CAR.width - BEVEL * 2,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelOffset: -BEVEL,
    bevelSegments: 5,
    curveSegments: 20,
  });
  g.translate(-CAR.length / 2, 0, -(CAR.width - BEVEL * 2) / 2);
  return g;
}

export function createMaterials() {
  return {
    steel: new THREE.MeshPhysicalMaterial({ color: 0xd5dae1, metalness: 0.82, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.25 }),
    door: new THREE.MeshPhysicalMaterial({ color: 0xb8bfc9, metalness: 0.75, roughness: 0.38 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0a101c, metalness: 0.3, roughness: 0.06, clearcoat: 1 }),
    blr: new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.3, roughness: 0.45 }),
    maa: new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.3, roughness: 0.45 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1b1f27, metalness: 0.4, roughness: 0.7 }),
    wheel: new THREE.MeshStandardMaterial({ color: 0x5b6270, metalness: 0.9, roughness: 0.35 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4dc, emissiveIntensity: 2.2 }),
    tail: new THREE.MeshStandardMaterial({ color: 0x3a0505, emissive: 0xff2a2a, emissiveIntensity: 1.2 }),
  };
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

function addSideDetails(car, m, { cab }) {
  const L = CAR.length;
  const zs = CAR.width / 2 + 0.004;
  const doorXs = [-1.75, 1.15];
  const windowXs = cab ? [-2.75, -0.8, 0.15, 2.1] : [-2.75, -0.8, 0.15, 2.2];

  for (const side of [1, -1]) {
    const z = zs * side;
    const stripeLen = cab ? L - 1.1 : L - 0.4;
    const stripeX = cab ? -0.35 : 0;
    const blue = new THREE.Mesh(box(stripeLen, 0.075, 0.012), m.blr);
    blue.position.set(stripeX, 0.43, z);
    const orange = new THREE.Mesh(box(stripeLen, 0.075, 0.012), m.maa);
    orange.position.set(stripeX, 0.34, z);
    car.add(blue, orange);

    for (const x of windowXs) {
      const w = new THREE.Mesh(box(cab && x > 2 ? 0.55 : 0.8, 0.5, 0.012), m.glass);
      w.position.set(x, 1.0, z);
      car.add(w);
    }
    for (const x of doorXs) {
      const door = new THREE.Mesh(box(0.86, 1.12, 0.014), m.door);
      door.position.set(x, 0.72, z);
      const seam = new THREE.Mesh(box(0.012, 1.12, 0.016), m.dark);
      seam.position.set(x, 0.72, z);
      const dw1 = new THREE.Mesh(box(0.3, 0.46, 0.018), m.glass);
      dw1.position.set(x - 0.2, 0.98, z);
      const dw2 = dw1.clone();
      dw2.position.x = x + 0.2;
      car.add(door, seam, dw1, dw2);
    }
  }
}

function addCabFront(car, m) {
  const L = CAR.length;
  // Windscreen lies on the straight slope from (L, 0.7) to (L - 0.55, H - 0.08).
  const x0 = L / 2;
  const x1 = L / 2 - 0.55;
  const y0 = 0.7;
  const y1 = CAR.height - 0.08;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const nx = dy / len;
  const ny = -dx / len;
  const screen = new THREE.Mesh(box(len * 0.86, 0.015, CAR.width - 0.34), m.glass);
  screen.rotation.z = Math.atan2(dy, dx);
  screen.position.set((x0 + x1) / 2 + nx * 0.01, (y0 + y1) / 2 + ny * 0.01, 0);
  car.add(screen);

  for (const side of [1, -1]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 24), m.lamp);
    lamp.rotation.z = Math.PI / 2;
    lamp.position.set(L / 2 + 0.005, 0.48, side * 0.43);
    car.add(lamp);
  }
  const coupler = new THREE.Mesh(box(0.3, 0.16, 0.36), m.dark);
  coupler.position.set(L / 2 + 0.1, 0.1, 0);
  car.add(coupler);
  return car;
}

function addRoofAndUnder(car, m) {
  for (const x of [-1.8, 1.4]) {
    const ac = new THREE.Mesh(box(1.6, 0.14, 0.9), m.door);
    ac.position.set(x, CAR.height + 0.07, 0);
    car.add(ac);
  }
  const under = new THREE.Mesh(box(3.2, 0.26, CAR.width - 0.36), m.dark);
  under.position.set(-0.1, -0.1, 0);
  car.add(under);
}

function bogie(m, wheels) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(box(1.9, 0.18, CAR.width - 0.4), m.dark);
  frame.position.y = 0.24;
  g.add(frame);
  const geo = new THREE.CylinderGeometry(0.21, 0.21, 0.1, 28);
  for (const x of [-0.6, 0.6]) {
    for (const z of [0.55, -0.55]) {
      const w = new THREE.Mesh(geo, m.wheel);
      w.rotation.x = Math.PI / 2;
      w.position.set(x, 0.21, z);
      g.add(w);
      wheels.push(w);
    }
  }
  return g;
}

/* Returns { group, wheels }. Front of the train faces +x; the lead nose sits at x = 0. */
export function buildTrain(m) {
  const group = new THREE.Group();
  const wheels = [];
  const cabGeo = extrudeBody(cabProfile(CAR.length, CAR.height));
  const midGeo = extrudeBody(boxProfile(CAR.length, CAR.height));
  const kinds = ['cab', 'mid', 'cab-rear'];

  kinds.forEach((kind, i) => {
    const car = new THREE.Group();
    const isCab = kind !== 'mid';
    const body = new THREE.Mesh(isCab ? cabGeo : midGeo, m.steel);
    body.castShadow = true;
    car.add(body);
    addSideDetails(car, m, { cab: isCab });
    addRoofAndUnder(car, m);
    if (isCab) addCabFront(car, m);
    if (kind === 'cab-rear') {
      car.traverse((o) => {
        if (o.material === m.lamp) o.material = m.tail;
      });
      car.rotation.y = Math.PI;
    }
    car.position.set(-CAR.length / 2 - i * (CAR.length + CAR.gap), CAR.floor, 0);
    group.add(car);

    for (const x of [-CAR.length / 2 + 1.3, CAR.length / 2 - 1.3]) {
      const b = bogie(m, wheels);
      b.position.set(car.position.x + x, 0, 0);
      group.add(b);
    }
    if (i > 0) {
      const gangway = new THREE.Mesh(box(CAR.gap + 0.1, 1.2, CAR.width - 0.3), m.dark);
      gangway.position.set(car.position.x + CAR.length / 2 + CAR.gap / 2, CAR.floor + 0.75, 0);
      group.add(gangway);
    }
  });

  group.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return { group, wheels, length: kinds.length * CAR.length + (kinds.length - 1) * CAR.gap };
}

/* Elevated viaduct: deck, rails, sleepers and piers fading into fog. */
export function buildViaduct({ concrete, rail }) {
  const group = new THREE.Group();
  const span = 360;
  const deck = new THREE.Mesh(box(span, 0.5, 4.2), concrete);
  deck.position.y = -0.3;
  deck.receiveShadow = true;
  group.add(deck);

  for (const side of [1, -1]) {
    const parapet = new THREE.Mesh(box(span, 0.42, 0.14), concrete);
    parapet.position.set(0, 0.15, side * 2.03);
    parapet.receiveShadow = true;
    group.add(parapet);
    const r = new THREE.Mesh(box(span, 0.07, 0.07), rail);
    r.position.set(0, 0.035, side * 0.55);
    r.receiveShadow = true;
    group.add(r);
  }

  const sleeperGeo = box(0.16, 0.05, 1.5);
  const count = Math.floor(span / 0.6);
  const sleepers = new THREE.InstancedMesh(sleeperGeo, concrete, count);
  const mtx = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    mtx.makeTranslation(-span / 2 + i * 0.6, -0.025, 0);
    sleepers.setMatrixAt(i, mtx);
  }
  sleepers.receiveShadow = true;
  group.add(sleepers);

  const pierGeo = box(1.1, 14, 1.6);
  for (let x = -span / 2; x <= span / 2; x += 14) {
    const pier = new THREE.Mesh(pierGeo, concrete);
    pier.position.set(x, -7.55, 0);
    group.add(pier);
  }
  return group;
}
