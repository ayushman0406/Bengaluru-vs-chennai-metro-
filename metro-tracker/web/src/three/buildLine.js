import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { lining } from './textures.js';

/* The line the two trains run on, in metres: x forwards, y up from the top of
   the rail, z across. A twin-track viaduct on piers is the default; four places
   along it belong to rounds of the race (choreography.js says which):

   station   an island platform, for "how many stations are open?"
   gap       an unfinished stretch whose deck is lowered in, for "who has built more of the plan?"
   tunnel    two bored tunnels, for cost per kilometre, which going underground drives up
   gantry    signals over both tracks, for "whose lines arrive less late?"

   Everything that repeats is instanced over a window of spans that follows the
   trains, so the line can be as long as the page is. */

export const TRACK = 3.2; // each track's distance from the middle of the line
export const SPAN = 28;
export const PLACES = {
  station: [9 * SPAN, 12 * SPAN],
  gap: [22 * SPAN, 24 * SPAN],
  tunnel: [26 * SPAN, 31 * SPAN],
  gantry: 1131,
};
const PLATFORM = 1.1; // level with the car floor
const DECK = -0.42;
const BORE = { r: 3.0, y: 1.72 };
const SEGMENT = 3.5;
const OPEN_END = 21; // metres of platform ahead of the canopy

// Concrete is kept dark and close to the page's navy: the trains are the brightest thing here.
const INK = {
  deck: 0x39425f,
  parapet: 0x4a5475,
  soffit: 0x2f3752,
  plinth: 0x545e7d,
  lid: 0x4d5776,
  steel: 0xb4bccb,
  dark: 0x171b26,
  shoe: 0x2a3040,
  platform: 0x454f6e,
  coping: 0xc9d0de,
  tactile: 0xb98c22,
  frame: 0x2f3854,
  canopy: 0x3e486a,
  fresh: 0x66718f, // newly cast
};

const T = (p = [0, 0, 0], r = [0, 0, 0]) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(...p);

/* Coloured parts, merged into one geometry per finish. */
class Parts {
  constructor() {
    this.lists = { matt: [], metal: [] };
  }
  add(geo, finish, matrix, color) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    g.applyMatrix4(matrix);
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.lists[finish].push(g);
    return this;
  }
  build(finish) {
    const g = mergeGeometries(this.lists[finish]);
    this.lists[finish].forEach((x) => x.dispose());
    return g;
  }
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const rbox = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 1, r);

/* A cross-section, as [z, y] points, run along the line from x = 0 to `length`. */
function run(points, length) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(-z, y))), { depth: length, bevelEnabled: false, steps: 1 });
  return g.rotateY(Math.PI / 2);
}
const mirrored = (half) => [...half, ...half.map(([z, y]) => [-z, y]).reverse()];

const GIRDER = mirrored([[5.36, DECK], [5.62, -0.62], [5.62, -0.86], [3.5, -1.2], [2.6, -2.7]]);
const PARAPET = [[5.36, DECK], [5.42, 0.56], [5.62, 0.56], [5.72, 0.46], [5.72, -0.8], [5.62, -0.86]];
const RAIL = [[-0.07, -0.17], [0.07, -0.17], [0.07, -0.155], [0.012, -0.13], [0.012, -0.045], [0.036, -0.03], [0.036, 0], [-0.036, 0], [-0.036, -0.03], [-0.012, -0.045], [-0.012, -0.13], [-0.07, -0.155]];
const RAILS = [-1, 1].flatMap((t) => [-1, 1].map((r) => t * TRACK + r * 0.75));

function addDeck(parts, length) {
  parts.add(run(GIRDER, length), 'matt', T(), INK.deck);
  for (const s of [1, -1]) parts.add(run(PARAPET.map(([z, y]) => [z * s, y]), length), 'matt', T(), INK.parapet);
}

function addTrough(parts, length) {
  parts.add(box(length, 0.16, 1.0), 'matt', T([length / 2, DECK + 0.08, 0]), INK.soffit);
  const lids = Math.round(length / 1.4);
  for (let i = 0; i < lids; i++) parts.add(box(1.36, 0.05, 0.92), 'matt', T([(i + 0.5) * 1.4, DECK + 0.18, 0]), INK.lid);
}

function addPlinths(parts, length, pieces) {
  const each = length / pieces;
  for (const z of RAILS) for (let i = 0; i < pieces; i++) parts.add(box(each - 0.34, 0.2, 0.58), 'matt', T([(i + 0.5) * each, DECK + 0.1, z]), INK.plinth);
}

function addRails(parts, length) {
  for (const z of RAILS) parts.add(run(RAIL.map(([dz, y]) => [z + dz, y]), length), 'metal', T(), INK.steel);
  for (const s of [1, -1]) {
    const z = s * (TRACK + 1.4);
    parts.add(box(length, 0.1, 0.08), 'metal', T([length / 2, 0.19, z]), INK.steel);
    parts.add(box(length, 0.03, 0.2), 'matt', T([length / 2, 0.37, z + s * 0.02]), INK.shoe);
    parts.add(box(length, 0.17, 0.02), 'matt', T([length / 2, 0.29, z + s * 0.12]), INK.shoe);
    for (let x = 1.75; x < length; x += 3.5) parts.add(box(0.12, 0.76, 0.06), 'matt', T([x, DECK + 0.38, z + s * 0.15]), INK.dark);
  }
}

/* One span of each repeating part, from x = 0 to SPAN. */
function spans() {
  const deck = new Parts();
  addDeck(deck, SPAN - 0.05);
  addTrough(deck, SPAN);
  for (const s of [1, -1]) {
    for (let x = 1.4; x < SPAN; x += 2.8) deck.add(box(0.05, 0.58, 0.05), 'metal', T([x, 0.85, s * 5.54]), INK.shoe);
    for (const y of [0.9, 1.14]) deck.add(box(SPAN, 0.035, 0.035), 'metal', T([SPAN / 2, y, s * 5.54]), INK.steel);
  }

  const track = new Parts();
  addPlinths(track, SPAN, 6);
  addRails(track, SPAN);

  const clips = new Parts();
  for (const z of RAILS) for (let x = 0.35; x < SPAN; x += 0.7) {
    clips.add(box(0.17, 0.03, 0.4), 'matt', T([x, DECK + 0.215, z]), INK.dark);
    clips.add(box(0.08, 0.05, 0.24), 'matt', T([x, DECK + 0.25, z]), INK.shoe);
  }

  const pier = new Parts();
  pier.add(run([[3.5, -2.76], [3.5, -3.1], [1.45, -4.7], [-1.45, -4.7], [-3.5, -3.1], [-3.5, -2.76]], 2.3).translate(-1.15, 0, 0), 'matt', T(), INK.parapet);
  pier.add(rbox(2.0, 24, 2.7, 0.45), 'matt', T([0, -16.6, 0]), INK.deck);

  return {
    deckMatt: deck.build('matt'),
    deckMetal: deck.build('metal'),
    trackMatt: track.build('matt'),
    trackMetal: track.build('metal'),
    clips: clips.build('matt'),
    pier: pier.build('matt'),
  };
}

/* The island platform between the two tracks. */
function station(materials) {
  const [x0, x1] = PLACES.station;
  const [from, length] = [x0 + 6, x1 - x0 - 6];
  const middle = from + length / 2;
  const parts = new Parts();
  parts.add(rbox(length, 0.3, 3.3, 0.04), 'matt', T([middle, PLATFORM - 0.15, 0]), INK.platform);
  parts.add(box(length - 0.6, PLATFORM - DECK - 0.3, 2.5), 'matt', T([middle, (PLATFORM + DECK - 0.3) / 2, 0]), INK.soffit);
  for (const s of [1, -1]) {
    parts.add(box(length, 0.02, 0.16), 'matt', T([middle, PLATFORM + 0.008, s * 1.55]), INK.coping);
    parts.add(box(length, 0.02, 0.3), 'matt', T([middle, PLATFORM + 0.008, s * 1.2]), INK.tactile);
  }
  for (let x = from + 1.4; x < x1; x += 1.4) parts.add(box(0.03, 0.012, 2.0), 'matt', T([x, PLATFORM + 0.006, 0]), INK.soffit);

  // A butterfly roof, high at its edges, with a light strip under each wing.
  // It stops short of the front, so the end of the platform is seen from ahead.
  const covered = length - OPEN_END;
  parts.add(run([[0, 4.62], [1.62, 4.94], [1.66, 5.03], [0, 4.76], [-1.66, 5.03], [-1.62, 4.94]], covered), 'matt', T([from, 0, 0]), INK.canopy);
  for (let x = 2.1; x < covered; x += 4.2) for (const s of [1, -1]) parts.add(box(0.1, 0.07, 1.62), 'matt', T([from + x, 4.92, s * 0.82], [-s * 0.166, 0, 0]), INK.fresh);
  const lights = [];
  for (const s of [1, -1]) {
    const strip = box(covered - 1, 0.04, 0.12);
    strip.applyMatrix4(T([from + covered / 2, 4.74, s * 0.86], [-s * 0.195, 0, 0]));
    lights.push(strip);
    // Lamps let into the platform's edge light the doors at the open end.
    lights.push(box(length - 1, 0.05, 0.02).translate(middle, PLATFORM - 0.1, s * 1.655));
  }
  for (let x = from + 5; x < x1 - 2; x += 8.4) {
    const inside = x < from + covered - 1;
    if (inside) {
      parts.add(rbox(0.32, 3.55, 0.26, 0.06), 'matt', T([x, PLATFORM + 1.77, 0]), INK.frame);
      for (const s of [1, -1]) parts.add(box(0.14, 0.1, 1.6), 'matt', T([x, 4.74, s * 0.8], [-s * 0.195, 0, 0]), INK.frame);
    }
    // A bench midway along each bay.
    if (inside && x + 4.2 < x1 - 4) {
      parts.add(rbox(2.2, 0.07, 0.9, 0.03), 'metal', T([x + 4.2, PLATFORM + 0.46, 0]), INK.steel);
      parts.add(rbox(2.2, 0.34, 0.05, 0.02), 'metal', T([x + 4.2, PLATFORM + 0.74, 0]), INK.steel);
      for (const e of [-0.8, 0.8]) parts.add(box(0.06, 0.44, 0.7), 'matt', T([x + 4.2 + e, PLATFORM + 0.22, 0]), INK.frame);
    }
  }
  const group = new THREE.Group();
  group.add(solid(parts.build('matt'), materials.matt), solid(parts.build('metal'), materials.metal), new THREE.Mesh(mergeGeometries(lights), materials.light));
  return group;
}

function solid(geometry, material, { cast = true } = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  return mesh;
}

/* The unfinished stretch: precast deck segments that come down into line, one
   after another, and the rails that follow them. */
class Gap {
  constructor(materials) {
    const [x0, x1] = PLACES.gap;
    this.x0 = x0;
    this.count = Math.round((x1 - x0) / SEGMENT);
    const parts = new Parts();
    parts.add(run(GIRDER, SEGMENT - 0.04), 'matt', T(), INK.parapet);
    for (const s of [1, -1]) parts.add(run(PARAPET.map(([z, y]) => [z * s, y]), SEGMENT - 0.04), 'matt', T(), INK.fresh);
    parts.add(box(SEGMENT - 0.04, 0.18, 1.0), 'matt', T([SEGMENT / 2, DECK + 0.09, 0]), INK.fresh);
    addPlinths(parts, SEGMENT, 1);
    this.segments = new THREE.InstancedMesh(parts.build('matt'), materials.matt, this.count);
    this.segments.castShadow = this.segments.receiveShadow = true;
    this.segments.frustumCulled = false;
    const rails = new Parts();
    addRails(rails, x1 - x0);
    this.rails = new THREE.Group();
    this.rails.add(solid(rails.build('metal'), materials.metal), solid(rails.build('matt'), materials.matt));
    this.rails.position.x = x0;
    this.group = new THREE.Group();
    this.group.add(this.segments, this.rails);
    this.setBuilt(0);
  }

  /* built runs 0 (piers only) to 1 (deck closed, rails through). */
  setBuilt(built) {
    if (built === this.built) return;
    this.built = built;
    const m = new THREE.Matrix4();
    for (let i = 0; i < this.count; i++) {
      // Each segment has its own slot in the first 85% of the build.
      const start = (i / this.count) * 0.7;
      const t = Math.min(1, Math.max(0, (built - start) / 0.15));
      const drop = (1 - t) ** 2.2;
      if (t <= 0) m.makeScale(0, 0, 0);
      else m.makeRotationZ(drop * 0.05).setPosition(this.x0 + i * SEGMENT, drop * 8, 0);
      this.segments.setMatrixAt(i, m);
    }
    this.segments.instanceMatrix.needsUpdate = true;
    const laid = Math.max(0, (built - 0.12) / 0.88);
    this.rails.visible = laid > 0.001;
    this.rails.scale.x = Math.max(0.001, laid);
  }
}

/* Two bored tunnels side by side. Only the inside of each bore is drawn, so
   from the side the near wall is cut away. At the far end a wall the colour of
   the page has two round openings in it, and the trains come out of them. */
function tunnel(materials) {
  const [x0, x1] = PLACES.tunnel;
  const length = x1 - x0;
  const group = new THREE.Group();
  const texture = lining();
  texture.repeat.set(1, length / 1.4);
  materials.lining.map = texture;

  const lights = [];
  const parts = new Parts();
  for (const s of [1, -1]) {
    const z = s * TRACK;
    const bore = new THREE.CylinderGeometry(BORE.r, BORE.r, length, 56, 1, true).rotateZ(-Math.PI / 2);
    bore.translate(x0 + length / 2, BORE.y, z);
    const mesh = new THREE.Mesh(bore, materials.lining);
    mesh.receiveShadow = true;
    group.add(mesh);
    parts.add(box(length, 0.3, 4.1), 'matt', T([x0 + length / 2, DECK - 0.15, z]), INK.soffit);
    // Evacuation walkway on the outer side, with a handrail.
    parts.add(box(length, 0.12, 0.62), 'matt', T([x0 + length / 2, 0.72, z + s * 2.36]), INK.lid);
    parts.add(box(length, 0.04, 0.04), 'metal', T([x0 + length / 2, 1.75, z + s * 2.72]), INK.steel);
    for (let x = x0 + 1; x < x1; x += 5.6) {
      for (const e of [1, -1]) {
        const a = 0.86;
        const lamp = box(1.5, 0.07, 0.1);
        lamp.applyMatrix4(T([x, BORE.y + Math.cos(a) * (BORE.r - 0.08), z + e * Math.sin(a) * (BORE.r - 0.08)], [e * a, 0, 0]));
        lights.push(lamp);
      }
    }
    const rim = new THREE.Shape().absarc(0, 0, BORE.r + 0.34, 0, Math.PI * 2);
    rim.holes.push(new THREE.Path().absarc(0, 0, BORE.r, 0, Math.PI * 2));
    const ring = new THREE.ExtrudeGeometry(rim, { depth: 0.6, bevelEnabled: false, curveSegments: 40 }).rotateY(Math.PI / 2);
    parts.add(ring, 'matt', T([x1 - 0.1, BORE.y, z]), INK.parapet);
  }

  const wall = new THREE.Shape([[-500, -220], [500, -220], [500, 320], [-500, 320]].map(([z, y]) => new THREE.Vector2(z, y)));
  for (const s of [1, -1]) wall.holes.push(new THREE.Path().absarc(s * TRACK, BORE.y, BORE.r + 0.02, 0, Math.PI * 2));
  const face = new THREE.Mesh(new THREE.ShapeGeometry(wall, 40).rotateY(Math.PI / 2), materials.page);
  face.position.x = x1;
  face.renderOrder = 2; // over everything inside the tunnel, under the lamps' halos
  group.add(solid(parts.build('matt'), materials.matt, { cast: false }), solid(parts.build('metal'), materials.metal, { cast: false }), new THREE.Mesh(mergeGeometries(lights), materials.light), face);
  return group;
}

/* Signals over both tracks: a red and a green aspect for each. */
class Gantry {
  constructor(materials) {
    const x = PLACES.gantry;
    const parts = new Parts();
    for (const z of [-5.0, 5.0]) parts.add(rbox(0.32, 7.0, 0.32, 0.05), 'matt', T([x, DECK + 3.5, z]), INK.frame);
    for (const y of [6.1, 6.6]) parts.add(rbox(0.16, 0.16, 10.3, 0.03), 'matt', T([x, y, 0]), INK.frame);
    for (let z = -4.5; z < 4.6; z += 0.9) parts.add(box(0.07, 0.5, 0.07), 'matt', T([x, 6.35, z], [z % 1.8 ? 0.5 : -0.5, 0, 0]), INK.frame);
    this.lamps = {};
    this.group = new THREE.Group();
    for (const [city, s] of [['BLR', 1], ['MAA', -1]]) {
      const z = s * TRACK;
      parts.add(rbox(0.22, 1.26, 0.66, 0.08), 'matt', T([x + 0.22, 5.5, z]), INK.dark);
      this.lamps[city] = {};
      for (const [name, y, color] of [['stop', 5.8, 0xff4a3a], ['go', 5.2, 0x4dffa0]]) {
        const material = new THREE.MeshBasicMaterial({ color, toneMapped: false });
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.19, 28).rotateY(Math.PI / 2), material);
        lens.position.set(x + 0.345, y, z);
        const hood = new THREE.CylinderGeometry(0.24, 0.24, 0.22, 28, 1, true, Math.PI, Math.PI);
        parts.add(hood, 'matt', T([x + 0.42, y, z], [0, 0, -Math.PI / 2]), INK.dark);
        const halo = new THREE.Sprite(materials.halo.clone());
        halo.material.color.set(color);
        halo.position.set(x + 0.7, y, z);
        halo.scale.setScalar(2.1);
        this.group.add(lens, halo);
        this.lamps[city][name] = { lens: material, base: new THREE.Color(color), halo };
      }
    }
    this.group.add(solid(parts.build('matt'), materials.matt));
    this.set('BLR', 0);
    this.set('MAA', 0);
  }

  /* go runs 0 (red) to 1 (green). */
  set(city, go) {
    const { stop, go: green } = this.lamps[city];
    const light = (lamp, on) => {
      lamp.lens.color.copy(lamp.base).multiplyScalar(0.07 + 0.93 * on);
      lamp.halo.material.opacity = on * 0.8;
      lamp.halo.visible = on > 0.01;
    };
    light(stop, go < 0.5 ? 1 : 0);
    light(green, go < 0.5 ? 0 : 1);
  }
}

/* Distance fog takes the line into the page's colour behind the trains; this does
   the same ahead of them, between two points along the line, so the track never
   runs on under the page's words. Piers also sink into it instead of reaching a ground. */
function dissolving(material, front, { sinks = false } = {}) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFront = front;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlace;').replace(
      '#include <begin_vertex>',
      /* glsl */ `#include <begin_vertex>
  {
    vec4 at = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      at = instanceMatrix * at;
    #endif
    vPlace = (modelMatrix * at).xy;
  }`,
    );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPlace;\nuniform vec2 uFront;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n${sinks ? 'diffuseColor.a *= smoothstep(-13.0, -3.6, vPlace.y);' : ''}`)
      .replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(uFront.x, uFront.y, vPlace.x));');
  };
  material.customProgramCacheKey = () => `line-${sinks}`;
  return material;
}

export function createLineMaterials(trainMaterials) {
  const front = { value: new THREE.Vector2(1e5, 2e5) };
  return {
    front,
    pier: dissolving(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, transparent: true }), front, { sinks: true }),
    matt: dissolving(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 }), front),
    metal: dissolving(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.85 }), front),
    lining: new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.BackSide }),
    light: new THREE.MeshBasicMaterial({ color: 0xf1f6ff, toneMapped: false }),
    page: new THREE.MeshBasicMaterial({ color: 0x141a33, toneMapped: false, fog: false, transparent: true }),
    halo: trainMaterials.halo,
  };
}

const BEHIND = 12;
const AHEAD = 6;
const NEAR = 2; // spans either side that get rail clips
const within = (k, [a, b]) => k * SPAN >= a && k * SPAN < b;

export class Line {
  constructor(materials) {
    this.group = new THREE.Group();
    const parts = spans();
    const repeat = (geometry, material, count, { cast = true } = {}) => {
      const mesh = new THREE.InstancedMesh(geometry, material, count);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    };
    const n = BEHIND + AHEAD + 1;
    this.deck = [repeat(parts.deckMatt, materials.matt, n), repeat(parts.deckMetal, materials.metal, n, { cast: false })];
    this.track = [repeat(parts.trackMatt, materials.matt, n, { cast: false }), repeat(parts.trackMetal, materials.metal, n)];
    this.clips = repeat(parts.clips, materials.matt, NEAR * 2 + 1, { cast: false });
    this.piers = repeat(parts.pier, materials.pier, n + 1, { cast: false });

    this.station = station(materials);
    this.gap = new Gap(materials);
    this.tunnel = tunnel(materials);
    this.page = materials.page;
    this.gantry = new Gantry(materials);
    this.group.add(this.station, this.gap.group, this.tunnel, this.gantry.group);
    this.follow(0);
  }

  /* The tunnel's wall closes as the camera comes out past it, so the way in is
     seen through it and the screen is never left empty. */
  seenFrom(cameraX) {
    const past = Math.min(1, Math.max(0, (cameraX - PLACES.tunnel[1] - 6) / 44));
    this.page.opacity = past * past * (3 - 2 * past);
    this.page.visible = past > 0;
  }

  /* Moves the repeating spans to where the trains are, and drops the places out of reach. */
  follow(x) {
    const k0 = Math.floor(x / SPAN);
    if (k0 === this.k0) return;
    this.k0 = k0;
    const at = new THREE.Matrix4();
    const none = new THREE.Matrix4().makeScale(0, 0, 0);
    const put = (meshes, i, k, show) => {
      const m = show ? at.makeTranslation(k * SPAN, 0, 0) : none;
      for (const mesh of meshes) mesh.setMatrixAt(i, m);
    };
    for (let i = 0; i <= BEHIND + AHEAD; i++) {
      const k = k0 - BEHIND + i;
      put(this.deck, i, k, !within(k, PLACES.gap) && !within(k, PLACES.tunnel));
      put(this.track, i, k, !within(k, PLACES.gap));
    }
    for (let i = 0; i <= NEAR * 2; i++) {
      const k = k0 - NEAR + i;
      put([this.clips], i, k, !within(k, PLACES.gap));
    }
    for (let i = 0; i <= BEHIND + AHEAD + 1; i++) {
      const k = k0 - BEHIND + i;
      put([this.piers], i, k, !(k * SPAN > PLACES.tunnel[0] && k * SPAN <= PLACES.tunnel[1]));
    }
    for (const mesh of [...this.deck, ...this.track, this.clips, this.piers]) mesh.instanceMatrix.needsUpdate = true;
    const reach = (a, b) => x > a - 260 && x < b + 330;
    this.station.visible = reach(...PLACES.station);
    this.gap.group.visible = reach(...PLACES.gap);
    this.tunnel.visible = reach(...PLACES.tunnel);
    this.gantry.group.visible = reach(PLACES.gantry, PLACES.gantry);
  }
}

/* The light the paint, glass and steel reflect: a dark room with one broad soft
   box overhead and a low strip down each side, so reflections run along the
   trains as a few clean shapes. */
export function studioEnvironment(renderer) {
  const scene = new THREE.Scene();
  const glow = (v, tint = [1, 1, 1]) => new THREE.MeshBasicMaterial({ color: new THREE.Color(v * tint[0], v * tint[1], v * tint[2]), side: THREE.DoubleSide });
  const add = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
  };
  add(new THREE.BoxGeometry(80, 40, 60), glow(0.16, [0.72, 0.85, 1.25]), 0, 12, 0);
  add(new THREE.BoxGeometry(52, 0.2, 8), glow(4.6, [0.93, 0.97, 1.06]), 0, 24, 0);
  for (const s of [1, -1]) {
    add(new THREE.BoxGeometry(70, 9, 0.2), glow(2.1, [0.95, 0.98, 1.05]), 0, 6, s * 29);
    add(new THREE.BoxGeometry(70, 0.5, 0.2), glow(5, [0.96, 0.98, 1.04]), 0, 15.5, s * 29);
  }
  // Something for a nose pointing at the camera to catch.
  add(new THREE.BoxGeometry(0.2, 5, 34), glow(1.1, [0.92, 0.97, 1.1]), 39, 17, 0);
  add(new THREE.PlaneGeometry(80, 60).rotateX(-Math.PI / 2), glow(0.07, [0.7, 0.8, 1.2]), 0, -4, 0);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.02);
  pmrem.dispose();
  scene.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
  return target.texture;
}
