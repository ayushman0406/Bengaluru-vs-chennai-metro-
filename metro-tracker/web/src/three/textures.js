import * as THREE from 'three';

/* Small procedural textures drawn once on a canvas: surface data for the 3D
   model, not illustrations. */

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

// Deterministic noise so the model looks the same on every load.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function finish(c, { srgb = true, repeat = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* Soft radial falloff, for the halo round a lamp. */
export function radial() {
  const [c, g] = canvas(128, 128);
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return finish(c, { srgb: false });
}

// A 5 × 7 dot-matrix face, for the letters the two destination boards need.
const GLYPHS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
};
export const BOARD_RATIO = 60 / 9;

/* The destination board: the train's city in lit dots, so colour is never the
   only thing telling the two trains apart. */
export function destination(text) {
  const [cols, rows, dot] = [60, 9, 14];
  const [c, g] = canvas(cols * dot, rows * dot);
  g.fillStyle = '#05070b';
  g.fillRect(0, 0, c.width, c.height);
  const start = Math.round((cols - (text.length * 6 - 1)) / 2);
  const lit = (x, y) => {
    const i = Math.floor((x - start) / 6);
    const glyph = GLYPHS[text[i]];
    return glyph?.[y - 1]?.[(x - start) % 6] === '1';
  };
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const on = x >= start && lit(x, y);
      g.fillStyle = on ? '#f4f8ff' : '#10151f';
      g.beginPath();
      g.arc((x + 0.5) * dot, (y + 0.5) * dot, dot * (on ? 0.47 : 0.3), 0, Math.PI * 2);
      g.fill();
    }
  }
  return finish(c);
}

/* Soft-edged dark strip laid under a train, where its body keeps light off the track. */
export function underShade() {
  const [c, g] = canvas(256, 64);
  const image = g.createImageData(256, 64);
  const ease = (v) => Math.min(1, Math.max(0, v)) ** 1.5;
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 256; x++) {
      const across = ease((1 - Math.abs((y + 0.5) / 32 - 1)) * 2.2);
      const along = ease(Math.min(x + 0.5, 255.5 - x) / 7);
      image.data[(y * 256 + x) * 4 + 3] = 255 * across * along;
    }
  }
  g.putImageData(image, 0, 0);
  return finish(c, { srgb: false });
}

/* A stretch of bored-tunnel lining, unrolled: precast rings with their joints
   and bolt pockets. u runs round the bore, v along it, one ring per repeat. */
export function lining() {
  const [c, g] = canvas(1024, 128);
  const r = rng(11);
  g.fillStyle = '#8f98ab';
  g.fillRect(0, 0, 1024, 128);
  for (let i = 0; i < 900; i++) {
    const v = 120 + r() * 60;
    g.fillStyle = `rgba(${v},${v + 6},${v + 18},0.10)`;
    g.fillRect(r() * 1024, r() * 128, 4 + r() * 40, 1 + r() * 5);
  }
  g.fillStyle = '#4a5164';
  g.fillRect(0, 0, 1024, 5);
  for (let i = 0; i < 6; i++) {
    const x = (i / 6) * 1024 + 40;
    g.fillRect(x, 0, 5, 128);
    g.fillStyle = '#5d657a';
    for (const y of [38, 84]) g.fillRect(x + 28, y, 20, 11);
    for (const y of [38, 84]) g.fillRect(x - 46, y, 20, 11);
    g.fillStyle = '#4a5164';
  }
  return finish(c, { repeat: true });
}
