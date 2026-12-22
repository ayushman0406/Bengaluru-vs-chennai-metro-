import * as THREE from 'three';

/* The livery, drawn as two flat views of the nose in metres: from the side
   (x along the car, y up) and from the front (|z| from the centre line, y up).
   materials.js projects them onto the shell per pixel, so an edge drawn as a
   smooth curve here is a smooth curve on the train. Behind the nose the body is
   the same all the way along, so it repeats the side view's first column.

   One layer list is drawn three times: as colour, as surface finish (clear
   coat, roughness, metalness) and, for the lamps, as glow. Both trains wear the
   same design; only the city's colour changes. */

// What each view covers, in metres, and how the two share one texture.
const SCALE = 1024 / 3.75; // pixels per metre at full size
export const CHART = {
  y0: -0.62,
  height: 3.75,
  x0: 4.6,
  length: 6,
  halfWidth: 1.5,
  split: (6 * SCALE) / 2048, // share of the texture's width used by the side view
  face: 9.86, // forward of this the front view takes over
};

export const CITY_PAINT = { BLR: '#1f5cf2', MAA: '#f4631a' };

// Finishes. coat is the clear coat's strength.
const PEARL = { color: '#eef1f5', rough: 0.42, metal: 0, coat: 0.9 };
const ROOF = { color: '#aeb6c2', rough: 0.55, metal: 0.1, coat: 0.2 };
const CITY = { color: 'city', rough: 0.36, metal: 0, coat: 1 };
const VISOR = { color: '#07090e', rough: 0.14, metal: 0, coat: 0.72 };
const SHADE = { color: '#1a1e27', rough: 0.7, metal: 0.1, coat: 0.05 };
const SEAM = { color: '#1c2230', rough: 0.8, metal: 0, coat: 0 };

/* The foot of the black band: level along the windows, dipping a little into the visor. */
const bandFoot = (p) => p.l(9.86, 1.02).c(9.4, 1.09, 8.6, 1.2, 7.6, 1.26).c(7.0, 1.3, 6.6, 1.3, 6.0, 1.3).l(3, 1.3);
/* Its head: along the top of the windows, then up over the roof behind the windscreen. */
const bandHead = (p) => p.m(3, 2.36).l(5.1, 2.36).c(5.75, 2.36, 6.05, 2.45, 6.32, 2.64).c(6.55, 2.8, 6.68, 2.95, 6.78, 3.25);

const SIDE = [
  [PEARL, (p) => p.rect(3, -1, 11, 4)],
  [ROOF, (p) => p.rect(3, 2.74, 11, 4)],
  // The city's colour: a stripe along the body that swells into the whole nose.
  [CITY, (p) =>
    p.m(3, 0.9).l(5.2, 0.9)
      .c(6.6, 0.9, 7.2, 0.72, 7.75, 0.34)
      .c(8.2, 0.02, 8.45, -0.32, 8.6, -0.7)
      .l(11, -0.7).l(11, 1.4).l(7.0, 1.4).l(7.0, 1.3)
      .c(6.5, 1.17, 5.9, 1.12, 5.2, 1.12).l(3, 1.12)],
  // A line of it outlining the black band's head, over the roof.
  [CITY, (p) => bandHead(p), { stroke: 0.15 }],
  // Windows, cab side window and windscreen in one unbroken black.
  [VISOR, (p) => bandFoot(bandHead(p).l(11, 3.25).l(11, 1.02))],
  // Sole bar, and a dark lip under the nose.
  [SHADE, (p) => p.rect(3, -1, 8.75, 0.07)],
  [SHADE, (p) => p.m(8.7, -0.7).c(8.8, -0.42, 9.0, -0.31, 9.4, -0.29).l(11, -0.29).l(11, -0.7)],
  // The joint between the cab module and the body.
  [SEAM, (p) => p.m(5.32, 0.07).l(5.32, 1.3), { stroke: 0.014 }],
];

const FRONT = [
  [CITY, (p) => p.rect(-1, -1, 2, 4)],
  [VISOR, (p) => p.m(-0.1, 0.9).c(0.5, 0.9, 0.95, 0.94, 1.3, 1.02).l(2, 1.02).l(2, 4).l(-0.1, 4)],
  [SHADE, (p) => p.rect(-1, -1, 2, -0.29)],
  // Air intake, and the hatch over the coupler.
  [SHADE, (p) => p.m(-0.1, -0.14).l(0.62, -0.14).c(0.72, -0.14, 0.76, -0.08, 0.74, -0.01).c(0.72, 0.05, 0.68, 0.08, 0.6, 0.08).l(-0.1, 0.08)],
  [SEAM, (p) => p.m(-0.1, 0.74).l(0.4, 0.74).c(0.47, 0.74, 0.5, 0.71, 0.5, 0.64).l(0.5, 0.08), { stroke: 0.013 }],
];

/* Lamps, in the front view: a light line along the foot of the visor and two
   lenses at its outer end. Brightness is in the red channel. */
export const LAMP = { z: 0.92, y: 1.075 };
const LAMPS = [
  [0.42, (p) => p.m(-0.1, 0.958).c(0.45, 0.958, 0.8, 0.985, 1.17, 1.05), { stroke: 0.024 }],
  [1, (p) => p.lens(0.8, 1.075, 0.19, 0.07, 0.12)],
  [1, (p) => p.lens(1.04, 1.108, 0.17, 0.07, 0.16)],
];

/* A pen that takes metres in one of the views and writes canvas pixels. */
function pen(g, toX, toY, scale) {
  const p = {
    m: (x, y) => (g.moveTo(toX(x), toY(y)), p),
    l: (x, y) => (g.lineTo(toX(x), toY(y)), p),
    c: (x1, y1, x2, y2, x, y) => (g.bezierCurveTo(toX(x1), toY(y1), toX(x2), toY(y2), toX(x), toY(y)), p),
    rect: (x0, y0, x1, y1) => (g.rect(toX(x0), toY(y1), toX(x1) - toX(x0), toY(y0) - toY(y1)), p),
    // A rounded bar centred on (x, y), tilted up towards the side of the train.
    lens: (x, y, w, h, tilt) => {
      g.save();
      g.translate(toX(x), toY(y));
      g.rotate(-tilt);
      g.roundRect((-w * scale) / 2, (-h * scale) / 2, w * scale, h * scale, (h * scale) / 2);
      g.restore();
      return p;
    },
  };
  return p;
}

function draw(width, layers, fill, background) {
  const height = width / 2;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d');
  g.fillStyle = background;
  g.fillRect(0, 0, width, height);
  const scale = height / CHART.height;
  const seamX = CHART.split * width;
  const toY = (y) => height - (y - CHART.y0) * scale;
  const views = [
    { x: 0, w: seamX, toX: (x) => (x - CHART.x0) * scale, layers: layers.side },
    { x: seamX, w: width - seamX, toX: (z) => seamX + z * scale, layers: layers.front },
  ];
  for (const v of views) {
    g.save();
    g.beginPath();
    g.rect(v.x, 0, v.w, height);
    g.clip();
    for (const [finish, shape, opts] of v.layers) {
      g.beginPath();
      shape(pen(g, v.toX, toY, scale));
      if (opts?.stroke) {
        g.lineWidth = opts.stroke * scale;
        g.lineCap = 'round';
        g.strokeStyle = fill(finish);
        g.stroke();
      } else {
        g.fillStyle = fill(finish);
        g.fill();
      }
    }
    g.restore();
  }
  return c;
}

function texture(c, srgb) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const LIVERY = { side: SIDE, front: FRONT };

export const liveryPaint = (city) => texture(draw(2048, LIVERY, (f) => (f.color === 'city' ? CITY_PAINT[city] : f.color), PEARL.color), true);
export const liveryFinish = () =>
  texture(draw(1024, LIVERY, (f) => `rgb(${Math.round(f.coat * 255)}, ${Math.round(f.rough * 255)}, ${Math.round(f.metal * 255)})`, '#000'), false);
export const liveryGlow = () => texture(draw(1024, { side: [], front: LAMPS }, (v) => `rgb(${Math.round(v * 255)}, 0, 0)`, '#000'), false);
