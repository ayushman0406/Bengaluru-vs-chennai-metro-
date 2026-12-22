---
name: metro-editorial-ui
description: >
  Design system for the Bengaluru vs Chennai metro race page.
  Use when changing UI, layout, Tailwind, typography, charts, nav, restyling,
  or when asked to make the site look more professional. Slash command: /metro-editorial-ui.
---

# Metro race UI

Civic data journalism framed as a race: two cities scored round by round on building, keeping to time and spending, while their two 3D trains run side by side behind the words. Every number is the real figure from the data, and so is the gap between the trains.

## Tokens

Owned by `metro-tracker/web/src/index.css`. One look, no theme toggle. Use the Tailwind utilities (`bg-ground`, `bg-surface`, `text-ink`, `text-muted`, `text-blr`, `text-maa`) or `var(--token)`. No raw hex colours in components.

| Token | Value | Use |
|---|---|---|
| `--ground` | `#141A33` | The page, and the colour the 3D line dissolves into |
| `--surface` | `#1B2241` | One tone step, for a section that needs its own field |
| `--tint-1…4` | `#1B2241` → `#3F4F8C` | The pipeline stages, darkest to lightest |
| `--ink` | `#EEF2F6` | All running text and headings: the trains' pearl paint |
| `--muted` | `#AAB3C8` | Secondary notes, the trailing city's number |
| `--blr` / `--maa` | `#6EA8FF` / `#FF9A52` | Bengaluru / Chennai, on the navy ground |
| `--pearl` / `--navy` / `--blr-deep` / `--maa-deep` | | The close (footer) inverts ground and ink |

Blue is always Bengaluru and orange is always Chennai. Colour is never the only signal: the leader is also named in words ("Bengaluru leads").

Type: **Epilogue** (variable), one family. Five steps only: `.t-small`, `.t-body` (17–19px), `.t-lead`, `.t-head` (40–88px, 900), `.t-display` (the scoreboard, 12vw). A round's two numbers are `.t-head` with `.t-pair`, which shrinks them below 40px on a phone so both stay on one line. Figures use `.figures` (tabular). Buttons are flat and square-cornered (`.button`, and `.button.compact` in the bar). Margins are `--margin` (16–32px) everywhere; sections are 18svh apart.

## The page

`src/App.jsx`, in order: `Hero` (the scoreboard: Bengaluru and its score on the top row, Chennai on the bottom row, the two trains between them, and a giant V beside Bengaluru's train and S beside Chennai's, `components/Versus.jsx`, in the backdrop under the canvas) → `Intro` → `Ride` (eight rounds) → `Flips` (rounds that can still flip) → `Timetables` (the live control: km in service on each city's own published dates) → `Deadlines` → `Pipeline` (proposed / sanctioned / under construction / open) → `Method` → `Footer` (share the scoreboard).

- Every number, and every claim a sentence makes about one, is worked out in `src/data/race.js` (`raceFrom`) from `overview.js`, or from the API's answer in the same shape. Figures change while the page is live, so they choose the sentence too: who leads, what an opening did to the gap, what is due next. A new claim needs its wording for when it stops being true, and a case in `test/words.test.js`. JSX holds no figures.
- When the API has newer figures than the open page, the bar offers "Show new figures" (`Nav.jsx`) and the reader decides when to turn to them. What the sources say that nobody has checked yet is listed in `Method`, as "Waiting for a check".
- A round with `scored: false` (network length, station count: Bengaluru opened first) is shown for information: both numbers in the ink, nobody leads, the tally does not move.
- Headlines fit two lines at every width (about 32 characters). No eyebrow labels above headings, no small uppercase letter-spaced labels, no 01/02/03 numbering, no monospace, no glass or blur, no gradients, no shadows on things at rest, no decorative rules (real tables may keep row lines).
- Pictures are credited photographs, or stills rendered from the 3D scene (`src/three/stills.js`; re-run `scripts/stills.sh` after changing the model) and captioned "Illustrative 3D models".

## The two trains

**The gap is the data.** Bengaluru runs in blue on the left track, Chennai in orange on the right. The distance between their noses is how far the trailing figure falls short of the leading one, as a share of a train's length (`src/lib/lead.js`). Everything that moves the trains reads that one rule: a round's margin (`lead` in `race.js`), the score on the first screen, the chosen date in the timetables. Unscored rounds run level. `GAP_RULE` explains it to the reader in Method, so change the rule and the sentence together.

The model, in `src/three/`, is built in metres and drawn with no texture files:

- `trainShell.js` lofts the car bodies. `livery.js` paints a side view and a front view, and the paint shader in `materials.js` projects them onto the car per pixel, so edges stay sharp however the mesh is cut. The glass shader ray-traces a car interior behind each pane.
- `buildTrain.js` assembles a generic three-car unit: one kit, worn by both trains in their own city's colour, with working doors and wheels. The only lettering is the city's name on the destination board.
- `buildLine.js` is the line they run on. Each round happens somewhere that is about its question: a station for stations, an unfinished span for the plan delivered, tunnel portals for cost per kilometre, signals for delay.
- Interpolated values reach a pixel slightly off, so compare them with a tolerance, never `==`. Layers closer than about 5 mm fight in the depth buffer.

The staging:

- `choreography.js` holds a shot per stop, one set for wide screens and one for tall. A shot names what to look at and from which side; `frame.js` solves the camera distance so the picture fills the space the page leaves. To make room for longer copy, change the layout and the shot follows.
- `tracks.js` makes the scene a function of scroll position alone, so scrolling back, jumping by a link and reloading mid-page all land on the same picture. Put new movement on a track. The exceptions are the arrival on load and the change of date in the timetables.
- The line dissolves into the page's colour ahead of the trains (`clear` in each shot) before it can reach a number. Type never crosses a train.
- Where the page is not pinned (reduced motion, or a screen under 520px tall) each section shows its own still, which scrolls with its words. `.backdrop`, the layer that holds the canvas and the VS, is fixed only under `PINNED`; exits and scrubs run only there too.
- Beside the timetables the panel keeps the page's ground, so the line ends where the words begin. On a narrow screen the trains get at most half the height, which keeps the dates in view, and a space more than 2.4 times as wide as it is tall gets the `strip` shot.
- To place something against an element that an animation moves, measure it with `laidOut()` (`src/lib/place.js`): `getBoundingClientRect()` gives wherever the animation has it at that moment.
- The scene renders only when something changed, and shaders compile before the first frame. Three.js loads after first paint. Without WebGL the page has no trains, and every figure is still there.

Rounds (`src/sections/Ride.jsx`): the question scrolls in with its section, the two numbers rise together a character at a time (`RiseText.jsx`; a figure is hidden or true, never a rolling false digit), then the gap opens, the leader keeps its colour and the other goes grey, and the score after the round appears top right.

## Motion

GSAP + ScrollTrigger, and Lenis as the only smooth-scroll engine. Pinned scenes (`PINNED` in `src/lib/motion.js`) whenever the screen is tall enough. The signature is type rising from behind its own baseline: the scoreboard on load (CSS, `.rise-on-load`), sinking back as the page leaves it, and each round's numbers. Each part of a section enters once, when it comes into view itself (`useEntrance`: 24px, 80ms apart), so a reader who jumps into the middle finds it there. `prefers-reduced-motion` is the master switch: no Lenis, no scrub, still trains, no hidden starting states. Use `fromTo`, so React's double-mount never leaves an element stuck, and `autoAlpha` to fade out anything that can take focus.

The reader's place survives a change of layout. `src/lib/keepPlace.js` remembers it as a part of the page and how far through that part, and goes back there after fonts load, a phone is turned, a window is resized, or "Show new figures" reloads the page; the browser's own scroll anchoring is off (`overflow-anchor`) because it miscounts the pins. A link to `#rounds` lands inside round 1, once its numbers are up (the scroll margin in `index.css`, from `PIN` in `Ride.jsx`).

## Guardrails

- The trains carry no BMRCL or CMRL logo or livery, and are captioned "Illustrative 3D models".
- Every figure comes from `overview.js`.
- One typeface.
- A missing figure reads "Not yet announced": use `fig()` / `UNAVAILABLE`.

## Verify

1440px desktop, a 768px tablet, a 390px phone, and a phone on its side (844×390). Scroll through every round: no word crosses a train, and text over the scene keeps 4.5:1 (3:1 for the giant names). Accepting a figure can make it a digit longer: look at the rounds' numbers at 320px too, where the pair has the least room. Turn the phone and resize the window half-way down: the same part of the page stays in view. Keyboard, forwards and backwards, through the nav, the timetable tabs (arrow keys) and the pipeline. First paint shows the score. Reduced motion shows still trains. `npm test` and `npm run build` pass; run the design inspector on `vite preview`.
