import * as THREE from 'three';

/* Small procedural textures drawn once on a canvas. They are surface data for the
   3D model (steel grain, lit interiors, signage), not illustrations. */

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

function finish(c, { srgb = true, repeat } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

/* Fine horizontal grain for stainless steel, used as a roughness map. */
export function brushedSteel() {
  const [c, g] = canvas(512, 512);
  const r = rng(7);
  g.fillStyle = '#7a7a7a';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const y = r() * 512;
    const v = 100 + r() * 70;
    g.strokeStyle = `rgba(${v},${v},${v},${0.25 + r() * 0.35})`;
    g.lineWidth = 0.6 + r() * 0.8;
    g.beginPath();
    const x = r() * 512;
    g.moveTo(x, y);
    g.lineTo(x + 40 + r() * 220, y + (r() - 0.5) * 0.6);
    g.stroke();
  }
  return finish(c, { srgb: false, repeat: [0.12, 0.6] });
}

/* What you see through a metro window: ceiling light strip, grab rails, seat backs. */
export function carInterior({ doorway = false } = {}) {
  const [c, g] = canvas(512, 256);
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#fff6e2');
  grad.addColorStop(0.18, '#f1e3c4');
  grad.addColorStop(0.65, '#cdbb98');
  grad.addColorStop(1, '#8f7f63');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);

  // Ceiling light strip.
  g.fillStyle = '#ffffff';
  g.fillRect(0, 10, 512, 10);
  // Far-side windows (darker sky band).
  g.fillStyle = 'rgba(60,80,110,0.55)';
  for (let x = 20; x < 512; x += 170) g.fillRect(x, 56, 130, 70);
  // Grab rail and poles.
  g.fillStyle = 'rgba(210,214,220,0.95)';
  g.fillRect(0, 40, 512, 4);
  for (let x = doorway ? 240 : 60; x < 512; x += doorway ? 600 : 130) g.fillRect(x, 40, 5, 216);

  if (doorway) {
    // Standing area: floor visible, no seats.
    g.fillStyle = '#6f6555';
    g.fillRect(0, 200, 512, 56);
  } else {
    // Longitudinal seat backs (blue) and floor.
    g.fillStyle = '#2b4f8f';
    for (let x = 0; x < 512; x += 128) {
      g.beginPath();
      g.roundRect(x + 6, 150, 116, 60, 10);
      g.fill();
    }
    g.fillStyle = '#5c5446';
    g.fillRect(0, 214, 512, 42);
  }
  return finish(c);
}

/* Amber dot-matrix destination display. */
export function ledBoard(text) {
  const [c, g] = canvas(1024, 128);
  g.fillStyle = '#0a0a0a';
  g.fillRect(0, 0, 1024, 128);
  g.fillStyle = '#ffb21e';
  g.font = '600 82px "IBM Plex Mono", ui-monospace, monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 512, 68);
  // Punch a dot grid through the text so it reads as LEDs.
  g.fillStyle = '#0a0a0a';
  for (let x = 0; x < 1024; x += 6) g.fillRect(x, 0, 2, 128);
  for (let y = 0; y < 128; y += 6) g.fillRect(0, y, 1024, 2);
  return finish(c);
}

/* Station name board. */
export function stationSign(name, sub) {
  const [c, g] = canvas(1024, 256);
  g.fillStyle = '#0f1b33';
  g.fillRect(0, 0, 1024, 256);
  g.fillStyle = '#ffffff';
  g.font = '800 104px Inter, system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(name, 512, 112);
  g.fillStyle = '#9fb3d9';
  g.font = '600 38px Inter, system-ui, sans-serif';
  g.fillText(sub, 512, 200);
  g.fillStyle = '#2563eb';
  g.fillRect(0, 238, 512, 18);
  g.fillStyle = '#ea580c';
  g.fillRect(512, 238, 512, 18);
  return finish(c);
}

/* Building facade: map (day) and emissive (lit windows at night). */
export function facade() {
  const [c, g] = canvas(256, 512);
  const [e, ge] = canvas(256, 512);
  const r = rng(42);
  g.fillStyle = '#d9dce1';
  g.fillRect(0, 0, 256, 512);
  ge.fillStyle = '#000';
  ge.fillRect(0, 0, 256, 512);
  for (let y = 12; y < 512; y += 22) {
    for (let x = 10; x < 256; x += 20) {
      g.fillStyle = r() > 0.15 ? '#9aa5b5' : '#c4ccd6';
      g.fillRect(x, y, 12, 13);
      if (r() > 0.55) {
        ge.fillStyle = r() > 0.3 ? '#ffd9a0' : '#cfe3ff';
        ge.fillRect(x, y, 12, 13);
      }
    }
  }
  return { map: finish(c), emissive: finish(e) };
}

/* Roof grille slats. */
export function grille() {
  const [c, g] = canvas(256, 64);
  g.fillStyle = '#4b5260';
  g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#1d2129';
  for (let x = 4; x < 256; x += 10) g.fillRect(x, 6, 5, 52);
  return finish(c);
}

/* Soft radial falloff, used for headlight beams and contact shadows. */
export function radial() {
  const [c, g] = canvas(128, 128);
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return finish(c, { srgb: false });
}
