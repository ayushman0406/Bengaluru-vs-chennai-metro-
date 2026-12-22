/* When the ride is pinned and scrubbed: at any width, as long as the screen is
   tall enough to hold a whole scene and motion is welcome. Shorter screens
   (phones on their side) get the same arrivals as the page scrolls past. */
export const PINNED = '(min-height: 520px) and (prefers-reduced-motion: no-preference)';

/* Whether the trains have the V and the S beside them, or above them: by the screen's
   shape, not its width, so a phone on its side is framed like the wide screen it is. */
export const WIDE = '(min-aspect-ratio: 8/7)';
