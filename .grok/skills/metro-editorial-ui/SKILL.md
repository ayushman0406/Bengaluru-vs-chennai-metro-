---
name: metro-editorial-ui
description: >
  Design system for the Bengaluru vs Chennai metro race page.
  Use when changing UI, layout, Tailwind, typography, charts, nav, restyling,
  or when asked to make the site look more professional. Slash command: /metro-editorial-ui.
---

# Metro race UI

Civic data journalism framed as a race: two cities scored round by round on building, keeping to time and spending, with a near-fullscreen 3D train between them. Every number is the real figure from the data.

## Tokens

Owned by `metro-tracker/web/src/index.css`. One look, no theme toggle: the page wears the train's livery. Use the Tailwind utilities (`bg-ground`, `bg-surface`, `text-ink`, `text-muted`, `text-blr`, `text-maa`) or `var(--token)`. No raw hex colours in components.

| Token | Value | Use |
|---|---|---|
| `--ground` | `#141A33` | The page: the navy of the sweep round the train's nose |
| `--surface` | `#1B2241` | One tone step, for a section that needs its own field |
| `--tint-1…4` | `#1B2241` → `#3F4F8C` | The pipeline stages, darkest to lightest |
| `--ink` | `#EEF2F6` | All running text and headings: the train's pearl paint |
| `--muted` | `#AAB3C8` | Secondary notes, the trailing city's number |
| `--blr` / `--maa` | `#6EA8FF` / `#FF9A52` | Bengaluru / Chennai, on the navy ground |
| `--pearl` / `--navy` / `--blr-deep` / `--maa-deep` | | The close (footer) inverts ground and ink |

Blue is always Bengaluru and orange is always Chennai. Colour is never the only signal: the leader is also named in words ("Bengaluru leads").

Type: **Epilogue** (variable), one family. Five steps only: `.t-small`, `.t-body` (17–19px), `.t-lead`, `.t-head` (40–88px, 900), `.t-display` (the scoreboard, 12vw). Figures use `.figures` (tabular). Buttons are flat and square-cornered (`.button`). Margins are `--margin` (16–32px) everywhere; sections are 18svh apart.

## The page

`src/App.jsx`, in order: `Hero` (the scoreboard: Bengaluru and its score on the top row, Chennai on the bottom row, the train between them, and a giant two-tone VS behind both, `components/Versus.jsx`, in the fixed layer under the canvas) → `Intro` → `Ride` (eight rounds) → `Flips` (rounds that can still flip) → `Timetables` (the live control: km in service on each city's own published dates) → `Deadlines` → `Pipeline` (proposed / sanctioned / under construction / open) → `Method` → `Footer` (share the scoreboard).

- Every number and sentence with a number is derived in `src/data/race.js` from `overview.js`. Never hard-code a figure in JSX.
- A round with `scored: false` (network length, station count: Bengaluru opened first) is shown for information: both numbers in the ink, nobody leads, the tally does not move.
- Headlines fit two lines at every width (about 32 characters). No eyebrow labels above headings, no small uppercase letter-spaced labels, no 01/02/03 numbering, no monospace, no glass or blur, no gradients, no shadows on things at rest, no decorative rules (real tables may keep row lines).
- Pictures are stills of the illustrative model, rendered from the 3D scene (`src/three/stills.js`, `scripts/stills.sh`), captioned "Illustrative 3D model".

## The 3D metro and the ride

- `src/three/buildTrain.js`: a generic three-car electric multiple unit modelled in metres (21 m cars, 2.88 m wide). Windows, sliding doors, the crew door, wipers, roof pods, bogies and gangways are separate parts, merged per material.
- `src/three/trainShell.js`: each car body is one lofted shell. On cab cars the roof rolls into a long raked windscreen, a skirt drops over the coupler, and a superellipse face closes the nose. Every vertex carries livery coordinates (U: metres along the car, then inwards across the face; V: floor centre to roof centre, mirrored so the livery is symmetrical).
- `src/three/livery.js`: the livery is painted in those coordinates as a canvas texture (colour, plus clear coat/roughness/metalness and a lamp glow map). Pearl-white body, a deep blue sweep, a dark wraparound windscreen above a white nose cone, raked lamp housings, and two thin stripes (blue for Bengaluru, orange for Chennai). No operator livery, logo or lettering.
- `src/three/buildStudio.js`: a bare stage, the track on the page's own colour with a shadow catcher; no room. `studioEnvironment()` builds the light the paint and glass reflect.
- `src/three/MetroScene.js`: transparent, renders on demand only, skips rendering while the train is hidden behind a section. Camera shots are in scene units; `shiftX`/`shiftY` move the whole picture by a fraction of the screen so the train sits in the gap a layout leaves for it.
- `src/three/choreography.js` owns the camera. The train arrives between the two cities, swings to the side for the intro, then brakes into each round with its own close shot (side-on or head-on on desktop so the track never runs behind a number; end-on on phones so it fills a tall screen). It fades out behind sections that have their own field and comes back for the timetables. After a jump (a link, a reload mid-page) it replays every move in page order.
- Rounds (`src/sections/Ride.jsx`): the question and its sentence fade in once they are clear of the train; the two numbers arrive from their own sides (sliding on wide screens, wiped in on narrow ones, where they sit on a band of their own); the leader keeps its colour and the other goes grey; the score after the round appears top right.
- Three.js loads after first paint. Without WebGL the page has no train, and every figure is still there.

## Motion

GSAP + ScrollTrigger, and Lenis as the only smooth-scroll engine. Pinned scenes (`PINNED` in `src/lib/motion.js`) whenever the screen is tall enough. The signature is the scoreboard rising from behind its own baselines on load (CSS, `.rise-on-load`). Sections enter once with `useEntrance` (parts rise 24px, 80ms apart). `prefers-reduced-motion` is the master switch: no Lenis, no scrub, a still train, no hidden starting states. Use `fromTo`, not `from`, so React's double-mount never leaves an element stuck.

## Do not

- Official BMRCL/CMRL logos. The train is captioned "Illustrative 3D model".
- Fake telemetry or any figure not in `overview.js`.
- A second typeface.
- Render `null` as `0`: use `fig()` / `UNAVAILABLE` ("Not yet announced").

## Verify

1440px desktop, a 768px tablet and a 390px phone. Keyboard through the nav, the timetable tabs (arrow keys) and the pipeline. First paint shows the score. Reduced motion freezes the train. `npm run build` passes; run the design inspector on `vite preview`.
