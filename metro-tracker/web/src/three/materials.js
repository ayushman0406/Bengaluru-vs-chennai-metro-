import * as THREE from 'three';
import { CAR } from './trainShell.js';
import { CHART, CITY_PAINT, liveryFinish, liveryGlow, liveryPaint } from './livery.js';
import { destination, radial } from './textures.js';

/* The trains' materials. Two of them are standard physical materials taught a
   little more:

   - paint reads the livery by projecting its side and front views through the
     car, per pixel, and leaves real openings where the doors are;
   - glass looks into the car. Behind each pane the shader traces the view ray
     through a room (ceiling lights, far wall and windows, benches, grab poles),
     so the inside shifts with the camera as a real interior would.

   Every mesh carries `car`: its position in car space, and w: which kind of car
   it is on (0 leading cab, 1 middle, 2 trailing cab, which faces backwards). */

export const DOORS = { cab: [-8.1, -3.1, 1.9], mid: [-7.5, -2.5, 2.5, 7.5], half: 0.68, y0: 0.07, y1: 2.03 };

/* How much of its own light a city's colour keeps in shade. Orange in shadow turns brown,
   and the colour is how the page says whose train it is. */
const KEPT = 0.3;

const f = (n) => Number(n).toFixed(4);

const DOOR_GLSL = /* glsl */ `
  // The kind reaches each pixel interpolated, so a 1 can arrive as 0.9999999: never compare it exactly.
  bool isKind(float kind, float wanted) { return abs(kind - wanted) < 0.5; }

  // Distance along the car from x to the middle of the nearest door.
  float toDoor(float x, float kind) {
    vec4 d = isKind(kind, 1.0) ? vec4(${DOORS.mid.map(f).join(', ')}) : vec4(${[...DOORS.cab, -99].map(f).join(', ')});
    vec4 a = abs(d - x);
    return min(min(a.x, a.y), min(a.z, a.w));
  }`;

const CAR_VERTEX = {
  pars: /* glsl */ `
  attribute vec4 car;
  varying vec4 vCar;
  varying vec3 vWorldAt;
  #ifdef USE_INSTANCING
    attribute vec3 leaf; // the car's middle along the train, its facing (1 or -1), its kind
  #endif`,
  main: /* glsl */ `
  {
    vec4 at = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      at = instanceMatrix * at;
      vCar = vec4(leaf.y * (at.x - leaf.x), at.y - ${f(CAR.FLOOR)}, leaf.y * at.z, leaf.z);
    #else
      vCar = car;
    #endif
    vWorldAt = (modelMatrix * at).xyz;
  }`,
};

function extend(material, key, uniforms, edit) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${CAR_VERTEX.pars}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${CAR_VERTEX.main}`);
    shader.fragmentShader = edit(shader.fragmentShader);
  };
  material.customProgramCacheKey = () => key;
  return material;
}

function paintMaterial(city, shared) {
  const uniforms = {
    uPaint: { value: liveryPaint(city) },
    uFinish: { value: shared.finish },
    uGlow: { value: shared.glow },
    uLamps: shared.lamps,
  };
  const material = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.05 });
  return extend(material, 'metro-paint', uniforms, (fragment) =>
    fragment
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
  varying vec4 vCar;
  uniform sampler2D uPaint;
  uniform sampler2D uFinish;
  uniform sampler2D uGlow;
  uniform float uLamps;
  ${DOOR_GLSL}`,
      )
      .replace(
        '#include <map_fragment>',
        /* glsl */ `
  if (abs(vCar.z) > 1.40 && vCar.y > ${f(DOORS.y0)} && vCar.y < ${f(DOORS.y1)} && toDoor(vCar.x, vCar.w) < ${f(DOORS.half)}) discard;
  bool middle = isKind(vCar.w, 1.0);
  float sideX = middle ? ${f(CHART.x0)} : vCar.x;
  float chartV = (vCar.y - ${f(CHART.y0)}) / ${f(CHART.height)};
  vec2 sideUv = vec2(clamp((sideX - ${f(CHART.x0)}) / ${f(CHART.length)}, 0.002, 0.998) * ${f(CHART.split)}, chartV);
  vec2 frontUv = vec2(${f(CHART.split)} + clamp(abs(vCar.z) / ${f(CHART.halfWidth)}, 0.004, 0.996) * ${f(1 - CHART.split)}, chartV);
  float front = middle ? 0.0 : smoothstep(${f(CHART.face)}, ${f(CHART.face + 0.04)}, vCar.x);
  vec4 finish = mix(texture2D(uFinish, sideUv), texture2D(uFinish, frontUv), front);
  // The flanks are less glossy than the nose. Seen along the train a full clear coat
  // mirrors the dark surroundings, and the city's colour goes with it.
  finish.r *= middle ? 0.5 : mix(0.5, 1.0, smoothstep(6.0, 9.6, vCar.x));
  diffuseColor.rgb *= mix(texture2D(uPaint, sideUv).rgb, texture2D(uPaint, frontUv).rgb, front);
  // The ends that face the next car are dark, like the bellows between them.
  float coupled = smoothstep(${f(CAR.L / 2 - 0.12)}, ${f(CAR.L / 2 - 0.05)}, middle ? abs(vCar.x) : -vCar.x);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.015, 0.022), coupled);
  finish.r *= 1.0 - coupled;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = finish.g;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = finish.b;')
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `
  vec3 own = diffuseColor.rgb;
  float chroma = max(own.r, max(own.g, own.b)) - min(own.r, min(own.g, own.b));
  totalEmissiveRadiance += own * smoothstep(0.35, 0.75, chroma) * ${f(KEPT)};
  totalEmissiveRadiance += front * texture2D(uGlow, frontUv).r * uLamps * (isKind(vCar.w, 2.0) ? vec3(1.0, 0.05, 0.03) * 1.2 : vec3(1.0, 0.97, 0.92) * 3.2);`,
      )
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n  material.clearcoat *= finish.r;'),
  );
}

const INTERIOR_GLSL = /* glsl */ `
  uniform vec3 uSeat;
  uniform float uInside;
  varying vec4 vCar;
  varying vec3 vWorldAt;
  ${DOOR_GLSL}

  // One thin bright line across the picture, softened to about a pixel.
  float hairline(float distance, float halfWidth) {
    float soft = max(fwidth(distance), 0.002);
    return (1.0 - smoothstep(halfWidth, halfWidth + soft, distance)) * clamp(halfWidth / soft, 0.0, 1.0);
  }

  // Colour seen from p (on the car's side) looking along d, in car space.
  vec3 interior(vec3 p, vec3 d, float kind) {
    float side = sign(p.z);
    float inward = max(-side * d.z, 0.02);
    const float WALL = 1.33;
    const float TOP = 2.3;
    const float FLOOR_Y = 0.05;

    float tWall = (abs(p.z) + WALL) / inward;
    float tCap = d.y > 0.0 ? (TOP - p.y) / max(d.y, 1e-4) : (FLOOR_Y - p.y) / min(d.y, -1e-4);
    float t = min(tWall, tCap);
    vec3 q = p + d * t;
    vec3 col;

    if (tWall < tCap) {
      // Far wall: pale panels, the windows opposite, and the doors between them.
      float door = toDoor(q.x, kind);
      float pane = step(0.92, door) * smoothstep(1.34, 1.36, q.y) * (1.0 - smoothstep(2.1, 2.12, q.y));
      float leafGlass = (1.0 - step(0.5, door)) * step(0.06, door) * smoothstep(0.95, 0.97, q.y) * (1.0 - smoothstep(1.92, 1.94, q.y));
      col = mix(vec3(0.50, 0.48, 0.45), vec3(0.98, 0.93, 0.85), smoothstep(0.1, 2.25, q.y));
      col = mix(col, uSeat * 0.55 + 0.10, 1.0 - step(0.68, door));
      // Night in the windows opposite, with the ceiling lights lying across them.
      float shine = smoothstep(1.5, 2.1, q.y) * 0.32;
      col = mix(col, vec3(0.10, 0.12, 0.19) + shine, max(pane, leafGlass));
    } else if (d.y > 0.0) {
      // Ceiling: two continuous lights either side of a pale panel.
      float strip = 1.0 - smoothstep(0.07, 0.10, abs(abs(q.z) - 0.52));
      col = mix(vec3(0.88, 0.84, 0.77), vec3(3.0, 2.9, 2.7), strip);
    } else {
      float sheen = smoothstep(0.55, 0.0, abs(abs(q.z) - 0.5));
      col = vec3(0.24, 0.24, 0.26) + 0.20 * sheen;
    }

    // The bench along the far wall: its face, its seat and its back.
    float reach = abs(p.z) + WALL;
    float tFace = (reach - 0.46) / inward;
    vec3 bench = p + d * tFace;
    if (bench.y < 0.46 && bench.y > 0.12 && toDoor(bench.x, kind) > 0.95 && tFace < t) {
      col = uSeat * 0.42;
      t = tFace;
    }
    float tSeat = (0.46 - p.y) / min(d.y, -1e-4);
    vec3 seat = p + d * tSeat;
    if (d.y < 0.0 && tSeat > tFace && tSeat < reach / inward && toDoor(seat.x, kind) > 0.95) {
      col = uSeat * (0.72 + 0.28 * smoothstep(0.02, 0.05, abs(fract(seat.x / 0.45) - 0.5)));
      t = tSeat;
    }
    float tBack = (reach - 0.07) / inward;
    vec3 back = p + d * tBack;
    if (back.y > 0.46 && back.y < 0.98 && toDoor(back.x, kind) > 0.95 && tBack <= t) {
      col = uSeat * (0.62 + 0.3 * smoothstep(0.46, 0.98, back.y));
      t = tBack;
    }

    // Grab poles by the doors, and a rail over each bench.
    float across = abs(p.z) / inward;
    vec3 aisle = p + d * across;
    float pole = abs(toDoor(aisle.x, kind) - 0.9) * inward / length(d.xz);
    if (across < t && aisle.y < TOP) col = mix(col, vec3(0.95, 0.97, 1.0), 0.9 * hairline(pole, 0.017));
    for (int i = -1; i <= 1; i += 2) {
      vec2 to = vec2(1.96 - p.y, float(i) * 0.42 - p.z);
      float along = dot(to, d.yz) / dot(d.yz, d.yz);
      float off = abs(to.x * d.z - to.y * d.y) / length(d.yz);
      if (along > 0.0 && along < t) col = mix(col, vec3(0.90, 0.92, 0.96), 0.85 * hairline(off, 0.014));
    }
    return col * mix(1.0, 0.7, clamp((t - 1.0) / 8.0, 0.0, 1.0));
  }`;

/* `pane` is a window you look through; without it, the open doorway itself. */
function insideMaterial(city, { pane }) {
  const uniforms = { uSeat: { value: new THREE.Color(CITY_PAINT[city]) }, uInside: { value: pane ? 0.8 : 0.95 } };
  const material = pane
    ? new THREE.MeshPhysicalMaterial({ color: 0x05070b, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03 })
    : new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 1, metalness: 0, envMapIntensity: 0 });
  return extend(material, `metro-inside-${pane}`, uniforms, (fragment) =>
    fragment.replace('#include <common>', `#include <common>\n${INTERIOR_GLSL}`).replace(
      '#include <emissivemap_fragment>',
      /* glsl */ `
  {
    float facing = isKind(vCar.w, 2.0) ? -1.0 : 1.0;
    vec3 look = normalize(vWorldAt - cameraPosition) * vec3(facing, 1.0, facing);
    totalEmissiveRadiance += interior(vCar.xyz, look, vCar.w) * uInside;
  }`,
    ),
  );
}

export function createMaterials() {
  const shared = { finish: liveryFinish(), glow: liveryGlow(), lamps: { value: 1 } };
  const forCity = (city) => ({
    paint: paintMaterial(city, shared),
    glass: insideMaterial(city, { pane: true }),
    doorway: insideMaterial(city, { pane: false }),
    leaf: new THREE.MeshPhysicalMaterial({ color: CITY_PAINT[city], emissive: CITY_PAINT[city], emissiveIntensity: KEPT, roughness: 0.38, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.08 }),
    sign: new THREE.MeshBasicMaterial({ map: destination(city === 'BLR' ? 'BENGALURU' : 'CHENNAI'), toneMapped: false }),
  });
  return {
    lamps: shared.lamps,
    BLR: forCity('BLR'),
    MAA: forCity('MAA'),
    // Everything else takes its colour from the mesh, so the parts merge into few draws.
    matt: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.15 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.7 }),
    halo: new THREE.SpriteMaterial({ map: radial(), color: 0xdcebff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
  };
}
