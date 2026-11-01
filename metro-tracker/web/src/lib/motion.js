/* When the ride is pinned and scrubbed: at any width, as long as the screen is
   tall enough to hold a whole scene and motion is welcome. Shorter screens
   (phones on their side) get the same arrivals as the page scrolls past. */
export const PINNED = '(min-height: 520px) and (prefers-reduced-motion: no-preference)';
