/* A place on the page, in terms that survive a change of layout: which of its parts, and how far
   through that part. The parts tile the page, as [{top, height}] from its top; a pinned scene
   counts with all the scroll it takes up. */

const within = (n, low, high) => Math.min(high, Math.max(low, n));

/** The place at a height of the page. */
export function placeAt(parts, height) {
  const part = Math.max(0, parts.findLastIndex((p) => p.top <= height));
  return { part, through: within((height - parts[part].top) / parts[part].height, 0, 1) };
}

/** The scroll position that puts a place in the middle of the screen. */
export const scrollFor = ({ part, through }, parts, view) => Math.max(0, parts[part].top + through * parts[part].height - view / 2);

/** Where an element is laid out on the page, whatever an animation is doing to it at the moment. */
export function laidOut(el) {
  let top = 0;
  for (let e = el; e; e = e.offsetParent) top += e.offsetTop;
  return { top, bottom: top + el.offsetHeight };
}

/** The id a link's #section names; none when the link is mangled. */
export function sectionOf(hash) {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return '';
  }
}

/** A place read back from storage; null unless it is one, on a page with this many parts. */
export function parsePlace(text, count) {
  try {
    const { part, through } = JSON.parse(text);
    return Number.isInteger(part) && part >= 0 && part < count && through >= 0 && through <= 1 && typeof through === 'number' ? { part, through } : null;
  } catch {
    return null;
  }
}
