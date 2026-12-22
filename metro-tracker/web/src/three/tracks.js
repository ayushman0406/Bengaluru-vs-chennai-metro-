/* Keyframes along the page. Everything the scene does is a function of how far
   the page has been scrolled: a track holds [scroll position, value] keys and
   sample() reads between them. Nothing depends on the order things were
   scrolled past, so jumping to a section, reloading half-way down or scrolling
   back up always gives the same picture. No DOM and no three.js here. */

const clamp01 = (t) => Math.min(1, Math.max(0, t));

export const EASE = {
  linear: (t) => t,
  // Slow at both ends: camera moves.
  inOut: (t) => t * t * t * (t * (t * 6 - 15) + 10),
  // Pulls away, then brakes for longer than it accelerated: the trains between rounds.
  travel: (t) => (t < 0.4 ? 2.5 * t * t : 1 - 0.6 * ((1 - t) / 0.6) ** 2),
  out: (t) => 1 - (1 - t) ** 3,
  in: (t) => t * t,
  // Stays put, then arrives in one step.
  hold: (t) => (t >= 1 ? 1 : 0),
};

const mix = (a, b, t) => {
  if (typeof a === 'number') return a + (b - a) * t;
  const out = {};
  for (const k of Object.keys(a)) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
};

const read = (value) => (typeof value === 'function' ? value() : value);

/** A track from [y, value, ease] keys; ease shapes the way into that key. Values may be numbers, flat objects of numbers, or functions returning either. */
export function track(keys) {
  const sorted = keys.map(([y, value, ease = 'inOut']) => ({ y, value, ease: EASE[ease] })).sort((a, b) => a.y - b.y);
  return (y) => {
    if (y <= sorted[0].y) return read(sorted[0].value);
    for (let i = 1; i < sorted.length; i++) {
      if (y >= sorted[i].y) continue;
      const [a, b] = [sorted[i - 1], sorted[i]];
      return mix(read(a.value), read(b.value), b.ease(clamp01((y - a.y) / (b.y - a.y || 1))));
    }
    return read(sorted[sorted.length - 1].value);
  };
}

/** Moves `from` towards `to` by the share a spring of time constant `tau` seconds covers in `dt`. */
export const follow = (from, to, dt, tau) => to + (from - to) * Math.exp(-dt / tau);
