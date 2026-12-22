/**
 * How far the leading train is ahead, in train lengths, for two figures: the
 * share by which the smaller one falls short of the larger. Equal figures run
 * level; a figure of nothing at all would be a whole train behind. Positive
 * when `a` leads, negative when `b` does. A missing figure moves nobody.
 */
export function leadOf(a, b, { less = false } = {}) {
  if (a == null || b == null) return 0;
  const [low, high] = [Math.min(a, b), Math.max(a, b)];
  if (high <= 0 || low === high) return 0;
  const gap = 1 - Math.max(0, low) / high;
  return a > b !== less ? gap : -gap;
}
