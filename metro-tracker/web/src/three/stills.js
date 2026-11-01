/* Framings for the still pictures on the page (public/images/*.jpg). In
   development, /?still=<name> renders one full-window on the page's colour so
   it can be captured; scripts/stills.sh captures them all. */
export const STILLS = {
  nose: { az: 34, el: 8, dist: 5.6, tx: -1.45, ty: 0.75, doors: 0 },
  'head-on': { az: 2, el: 5, dist: 7.4, tx: -0.2, ty: 0.85, doors: 0 },
  stripes: { az: 90, el: 1, dist: 2.6, tx: -1.35, ty: 0.86, doors: 0 },
  doors: { az: 90, el: 2, dist: 4.4, tx: -2.75, ty: 0.86, doors: 1 },
  track: { az: 7, el: 9, dist: 7.5, tx: 6, ty: 0.25, doors: 0, hideTrain: true },
};

export function applyStill(scene, name) {
  const still = STILLS[name];
  if (!still) return false;
  const { hideTrain, ...state } = still;
  Object.assign(scene.state, { trainX: 0, px: 0, py: 0, shiftX: 0, shiftY: 0, opacity: 1 }, state);
  scene.train.visible = !hideTrain;
  scene.markDirty();
  scene.render();
  return true;
}
