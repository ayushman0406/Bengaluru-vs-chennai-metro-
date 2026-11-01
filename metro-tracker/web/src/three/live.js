/* The running scene, shared with the HUD so it can read door state without React state. */
export const live = { scene: null };

/* Credit for a downloaded 3D model, shown wherever the model is captioned. */
export const MODEL_EVENT = 'metro:model';
export function announceModel(credit) {
  live.credit = credit;
  window.dispatchEvent(new CustomEvent(MODEL_EVENT, { detail: credit }));
}
