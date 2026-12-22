/* Set views of the model with no page around it. In development, /?still=<name>
   renders one full window on the page's colour. scripts/stills.sh captures the
   picture used in the Method section; the others are for checking the model. */
const PARKED = { x: 0, lead: 0, doors: 0, built: 0, goBLR: 0, goMAA: 0, px: 0, py: 0, shiftX: 0, shiftY: 0, tz: 0, fov: 28, front: 60, reach: 120, opacity: 1 };

export const STILLS = {
  noses: { az: 13, el: 3.5, dist: 24.5, tx: -1.6, ty: 1.95, tz: -0.3 },
  nose: { az: 34, el: 7, dist: 22, tx: -3.6, ty: 1.9, tz: 1.6 },
};

export function applyStill(scene, still) {
  const view = typeof still === 'string' ? STILLS[still] : still;
  if (!view) return false;
  Object.assign(scene.state, PARKED, view);
  scene.markDirty();
  scene.render();
  return true;
}
