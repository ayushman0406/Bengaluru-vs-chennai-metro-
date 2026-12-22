/* Framing: where the camera has to stand for part of the scene to fill a given
   box on the screen. Layouts differ at every width and every sentence length,
   so a shot says what to look at and from which side, and the distance and the
   picture's position are solved from the gap the page actually leaves.

   Plain arithmetic, no three.js, so it can be tested on its own. Angles are in
   degrees; az 0 looks at the trains head on, 90 from the +z side. */

const RAD = Math.PI / 180;

/** Pixel bounds of a box of the scene ({x,y,z} pairs, metres) seen from `cam` in a w × h view. */
export function project(subject, { az, el, dist, fov, target }, { w, h }) {
  const [ca, sa, ce, se] = [Math.cos(az * RAD), Math.sin(az * RAD), Math.cos(el * RAD), Math.sin(el * RAD)];
  const back = [ce * ca, se, ce * sa]; // from the target to the camera
  const right = [sa, 0, -ca];
  const up = [-se * ca, ce, -se * sa];
  const half = Math.tan((fov * RAD) / 2);
  const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  for (const x of subject.x) for (const y of subject.y) for (const z of subject.z) {
    const v = [x - target[0], y - target[1], z - target[2]];
    const dot = (a) => v[0] * a[0] + v[1] * a[1] + v[2] * a[2];
    const depth = Math.max(0.5, dist - dot(back));
    const px = w / 2 + ((dot(right) / (depth * half)) * h) / 2;
    const py = h / 2 - ((dot(up) / (depth * half)) * h) / 2;
    box.left = Math.min(box.left, px);
    box.right = Math.max(box.right, px);
    box.top = Math.min(box.top, py);
    box.bottom = Math.max(box.bottom, py);
  }
  return box;
}

const middle = ([a, b]) => (a + b) / 2;

/**
 * Solves a shot for a gap in the page.
 *   shot  { az, el, fov, subject, behind, fit: 'height' | 'both', align }
 *         behind: more of the scene that may run out of the sides but must not rise above the gap
 *         align: where the subject's middle sits across the gap, 0 to 1
 *   gap   { left, right, top, bottom } in pixels
 *   view  { w, h, fov }, whose fov is used when the shot sets none
 * Returns { az, el, fov, dist, tx, ty, tz, shiftX, shiftY }, the last two as fractions of the view.
 */
export function frame(shot, gap, view) {
  const { subject, behind, fit = 'both', align = 0.5, fov = view.fov } = shot;
  const target = [middle(subject.x), middle(subject.y), middle(subject.z)];
  const room = { w: Math.max(40, gap.right - gap.left), h: Math.max(40, gap.bottom - gap.top) };
  const cam = { az: shot.az, el: shot.el, fov, dist: 60, target };
  const bounds = () => {
    const b = project(subject, cam, view);
    if (behind) b.top = Math.min(b.top, project(behind, cam, view).top);
    return b;
  };
  // The picture's size is close to 1 / distance, so a few corrections settle it.
  for (let i = 0; i < 24; i++) {
    const b = bounds();
    const byHeight = (b.bottom - b.top) / room.h;
    const over = fit === 'height' ? byHeight : Math.max(byHeight, (b.right - b.left) / room.w);
    cam.dist = Math.min(600, Math.max(6, cam.dist * over ** 0.9));
  }
  const b = bounds();
  return {
    az: shot.az,
    el: shot.el,
    fov,
    dist: cam.dist,
    tx: target[0],
    ty: target[1],
    tz: target[2],
    shiftX: (gap.left + room.w * align - (b.left + b.right) / 2) / view.w,
    shiftY: ((gap.top + gap.bottom) / 2 - (b.top + b.bottom) / 2) / view.h,
  };
}
