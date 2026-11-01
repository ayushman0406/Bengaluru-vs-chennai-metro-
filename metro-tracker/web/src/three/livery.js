import * as THREE from 'three';
import { LIVERY, NOSE, bodyV, FLOOR_V } from './trainShell.js';

/* The livery, painted in the shell's (U, V) space: U is metres along the car
   (past the brow, metres inwards across the face), V runs from the floor
   centre (0) to the roof centre (1). One layer list is drawn twice, as colour
   and as surface finish (clear coat, roughness, metalness), so every region
   keeps the same smooth edge in both maps. Lamps live in a separate glow map. */

const F = NOSE.brow; // the face starts here; F + d is d metres in from its edge

// Where the head and tail lamps sit, in livery space.
export const LAMP = { u: F + 0.55, v: 0.75 };

// Finishes. coat is the clear coat's strength: glass gets little, so its reflections stay soft.
const PAINT = { color: '#eef2f6', rough: 0.34, metal: 0.2, coat: 1 }; // pearl white
const SWEEP = { color: '#142274', rough: 0.3, metal: 0.1, coat: 0.7 }; // deep blue
const GLASS = { color: '#0c121c', rough: 0.16, metal: 0, coat: 0.25 };
const UNDER = { color: '#2a2f37', rough: 0.62, metal: 0.25, coat: 0.1 };
const HOUSING = { color: '#05070b', rough: 0.08, metal: 0.1, coat: 1 };
const BLR = { color: '#2563eb', rough: 0.28, metal: 0.2, coat: 1 };
const MAA = { color: '#ea580c', rough: 0.28, metal: 0.2, coat: 1 };

/* Path helper that takes livery coordinates and writes canvas pixels. */
function pen(g, w, h) {
  const X = (u) => ((u - LIVERY.u0) / (LIVERY.u1 - LIVERY.u0)) * w;
  const Y = (v) => (1 - v) * h;
  const p = {
    X,
    Y,
    begin: () => (g.beginPath(), p),
    m: (u, v) => (g.moveTo(X(u), Y(v)), p),
    l: (u, v) => (g.lineTo(X(u), Y(v)), p),
    c: (u1, v1, u2, v2, u, v) => (g.bezierCurveTo(X(u1), Y(v1), X(u2), Y(v2), X(u), Y(v)), p),
    rect: (u0, v0, u1, v1) => (g.rect(X(u0), Y(v1), X(u1) - X(u0), Y(v0) - Y(v1)), p),
    ellipse: (u, v, ru, rv, rot = 0) => (g.ellipse(X(u), Y(v), X(LIVERY.u0 + ru), h * rv, rot, 0, Math.PI * 2), p),
    close: () => (g.closePath(), p),
    // Smooth curve through [u, v] points, continuing from the current point.
    through: (pts) => {
      p.l(...pts[0]);
      for (let i = 0; i < pts.length - 1; i++) {
        const [a, b, c, d] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
        p.c(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
      }
      return p;
    },
  };
  return p;
}

const stripe = (lo, hi, end) => (p) => {
  const [a, b] = [bodyV(lo), bodyV(hi)];
  p.begin().m(LIVERY.u0 - 1, a).l(end - 0.5, a).c(end - 0.2, a, end - 0.05, (a + b) / 2, end, b).l(LIVERY.u0 - 1, b).close();
};

/* Paint layers, bottom to top. */
const LAYERS = [
  [PAINT, (p) => p.begin().rect(LIVERY.u0 - 1, -0.1, LIVERY.u1 + 1, 1.1)],
  // Underside of the floor and the skirt.
  [UNDER, (p) => p.begin().rect(LIVERY.u0 - 1, -0.1, F + 0.06, FLOOR_V)],
  // Two city stripes, ending in a point before the sweep.
  [BLR, stripe(1.1, 1.18, 8.35)],
  [MAA, stripe(1.2, 1.27, 8.5)],
  // Cab side window, its front edge raked to follow the sweep.
  [GLASS, (p) =>
    p.begin()
      .m(5.55, bodyV(1.62)).l(6.42, bodyV(1.62))
      .c(6.55, bodyV(1.62), 6.62, bodyV(1.7), 6.66, bodyV(1.8))
      .l(6.86, bodyV(2.24))
      .c(6.9, bodyV(2.33), 6.84, bodyV(2.38), 6.74, bodyV(2.38))
      .l(5.55, bodyV(2.38))
      .c(5.45, bodyV(2.38), 5.4, bodyV(2.33), 5.4, bodyV(2.26))
      .l(5.4, bodyV(1.74))
      .c(5.4, bodyV(1.67), 5.45, bodyV(1.62), 5.55, bodyV(1.62))
      .close()],
  // Wraparound windscreen: from the roof roll down to the brow, with a low
  // white beak rising into its foot at the centre line.
  [GLASS, (p) =>
    p.begin()
      .m(6.95, 1.05)
      .c(6.98, 0.93, 7.05, 0.86, 7.2, 0.83)
      .c(8.0, 0.76, 9.2, 0.66, F + 0.06, 0.62)
      .c(F + 0.16, 0.64, F + 0.18, 0.74, F + 0.14, 0.8)
      .c(F + 0.1, 0.85, F + 0.02, 0.9, F - 0.06, 0.93)
      .c(F - 0.1, 0.95, F - 0.12, 0.98, F - 0.12, 1.05)
      .close()],
  // The sweep: from the roof edge behind the windscreen, down the side of the
  // nose, round onto the corners of the face and under its chin.
  [SWEEP, (p) =>
    p.begin()
      .m(6.8, 0.91)
      .c(6.62, 0.88, 6.57, 0.8, 6.66, 0.76)
      .c(7.3, 0.62, 8.6, 0.46, 9.35, 0.35)
      .c(9.6, 0.31, F - 0.05, 0.27, F, 0.2)
      .l(F, -0.1)
      .l(F + 0.34, -0.1)
      // Inner edge: a straight line down each side of the face when seen head on.
      .through([[F + 0.34, 0.2], [F + 0.55, 0.26], [F + 0.75, 0.33], [F + 0.9, 0.42], [F + 0.97, 0.5], [F + 0.93, 0.58], [F + 0.85, 0.65], [F + 0.74, 0.705]])
      .c(F + 0.55, 0.75, F + 0.3, 0.785, F + 0.12, 0.79)
      .c(F, 0.76, F - 0.2, 0.7, 9.2, 0.69)
      .c(8.4, 0.72, 7.6, 0.82, 7.2, 0.89)
      .c(7.08, 0.915, 6.94, 0.925, 6.8, 0.91)
      .close()],
  // Lamp housing at each upper corner of the face, raked under the windscreen.
  [HOUSING, (p) =>
    p.begin()
      .m(F + 0.2, 0.79)
      .c(F + 0.4, 0.795, F + 0.75, 0.75, F + 0.9, 0.705)
      .c(F + 0.95, 0.69, F + 0.92, 0.67, F + 0.85, 0.675)
      .c(F + 0.65, 0.7, F + 0.4, 0.74, F + 0.22, 0.755)
      .c(F + 0.15, 0.76, F + 0.14, 0.785, F + 0.2, 0.79)
      .close()],
];

/* Lamps, drawn only into the glow maps. */
const lamps = (p) => p.begin().ellipse(F + 0.42, 0.767, 0.055, 0.015).ellipse(F + 0.67, 0.733, 0.055, 0.015);
const DEST = [7.36, 0.935, 7.5, 1.05];

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function texture(c, srgb) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function drawLayers(w, h, fill) {
  const [c, g] = canvas(w, h);
  const p = pen(g, w, h);
  for (const [finish, shape] of LAYERS) {
    shape(p);
    g.fillStyle = fill(finish);
    g.fill();
  }
  return c;
}

function glowMap(lampColor) {
  const [c, g] = canvas(1024, 512);
  const p = pen(g, 1024, 512);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 1024, 512);
  g.fillStyle = lampColor;
  lamps(p);
  g.fill();
  // Amber destination display at the head of the windscreen, as a dot matrix.
  const [u0, v0, u1, v1] = DEST;
  const [x0, x1, y0, y1] = [p.X(u0), p.X(u1), Math.max(0, p.Y(v1)), p.Y(v0)];
  g.fillStyle = '#5c3806';
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.fillStyle = '#ffb21e';
  for (let x = x0 + 1; x < x1 - 1; x += 3) for (let y = y0 + 1; y < y1 - 1; y += 3) g.fillRect(x, y, 2, 2);
  return texture(c, true);
}

export function liveryTextures() {
  const orm = texture(
    drawLayers(1024, 512, (f) => `rgb(${Math.round(f.coat * 255)}, ${Math.round(f.rough * 255)}, ${Math.round(f.metal * 255)})`),
    false,
  );
  return {
    map: texture(drawLayers(2048, 1024, (f) => f.color), true),
    orm,
    glowFront: glowMap('#ffffff'),
    glowRear: glowMap('#ff2a1c'),
  };
}
