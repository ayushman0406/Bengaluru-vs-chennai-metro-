/* What the page and the running scene tell each other. */
export const live = { scene: null, credit: null, lead: null };

/* How far ahead Bengaluru would be on the date chosen in the timetables, in train lengths. */
export const LEAD_EVENT = 'metro:lead';
export function showLead(lead) {
  live.lead = lead;
  window.dispatchEvent(new CustomEvent(LEAD_EVENT, { detail: lead }));
}

/* Credit for a downloaded 3D model, shown wherever the model is captioned. */
export const MODEL_EVENT = 'metro:model';
export function announceModel(credit) {
  live.credit = credit;
  window.dispatchEvent(new CustomEvent(MODEL_EVENT, { detail: credit }));
}
