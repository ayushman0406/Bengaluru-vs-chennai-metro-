/* When scenes are pinned and scrubbed: at any width, as long as the screen is
   tall enough to hold a whole one and motion is welcome. Elsewhere (a phone on
   its side, reduced motion) each section is a picture that scrolls with its words. */
export const PINNED = '(min-height: 520px) and (prefers-reduced-motion: no-preference)';

/* Whether the trains have the V and the S beside them, or above them: by the screen's
   shape, not its width, so a phone on its side is framed like the wide screen it is. */
export const WIDE = '(min-aspect-ratio: 8/7)';
