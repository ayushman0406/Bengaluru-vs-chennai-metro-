---
name: metro-editorial-ui
description: >
  Editorial design system for the Bengaluru vs Chennai Metro tracker.
  Use when changing UI, layout, Tailwind, typography, charts, cards, nav, restyling,
  or when asked to make the site look more professional. Slash command: /metro-editorial-ui.
---

# Metro editorial UI

Showroom data journalism in light and dark: frosted glass panels over a studio-lit 3D metro that carries the scroll story. Numbers stay the real figures from the data.

## Tokens

Owned by `metro-tracker/web/src/index.css`. Do not invent a second palette. Use the Tailwind utilities (`text-ink`, `bg-panel`, `border-line`, `text-blr` …) or `var(--token)`. Never use raw `slate-*`, `blue-*` or hex colours in components.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--page` | `#FAFAF7` | `#070A12` | Page |
| `--panel` / `--panel-elevated` | `#FFFFFF` / `#F4F5F2` | `#0E1420` / `#131B2A` | Cards / wells |
| `--ink` / `--ink-body` | `#0F172A` / `#334155` | `#E6EAF2` / `#C3CAD6` | Headings / body |
| `--muted` | `#5B6474` | `#94A3B8` | Secondary text (≥ 4.5:1 on `--page`) |
| `--line` / `--line-strong` | `#E3E5E8` / `#C9CED6` | slate 16% / 30% | Hairlines |
| `--blr` | `#2563EB` | `#60A5FA` | Bengaluru |
| `--maa` | `#EA580C` | `#FB923C` | Chennai |
| `--late` | `#DC2626` | `#FB7185` | Delay / worse |
| `--over` | `#B45309` | `#FBBF24` | Cost overrun only |
| `--ok` | `#047857` | `#34D399` | Leading (rare) |
| `--on-accent` | `#FFFFFF` | `#070A12` | Text on a city/status fill |

City hue never changes between themes: blue = Bengaluru, orange = Chennai.

Theme lives on `<html data-theme>`. An inline script in `index.html` sets it before first paint, and `ThemeToggle` saves the reader's choice.

Type: **Newsreader** for `h1`/`h2`, **Inter** for UI, **IBM Plex Mono** for figures (`font-fig`). Cards use `.card` (12px radius, hairline, `--shadow`); pills are 999px. Section padding `py-16 sm:py-24`. Narrative `max-w-5xl`, tables `max-w-7xl`.

## Components

- `SectionHeader`: kicker, display `h2`, one-line lede. Headlines are questions or plain statements, never insults ("waste", "victor").
- Battle and round figures come from `ROUNDS` via `src/data/battles.js`. Never hard-code a figure in JSX.
- Winner rows: full opacity plus a "Leads" text label. Loser rows: ~0.55 opacity. Colour is never the only signal.
- Charts: city colour = who. Hatch = still overrunning. Use `ChartTooltip`, a `--line` grid and `var(--…)` for fills and strokes.
- Source disagreements: `SourceDiscrepancyBadge` (Escape closes it, focus returns to the button).
- Panels are frosted glass (`.card`, `.glass-row`, `.hud-pill`), defined once in `index.css` with tokens for both themes.

## The 3D metro and the ride

- `src/three/buildTrain.js`: a generic three-car electric multiple unit modelled in metres (21 m cars, 2.88 m wide). Windows, sliding doors, the crew door, wipers, roof pods, bogies and gangways are separate parts, merged per material.
- `src/three/trainShell.js`: each car body is one lofted shell. On cab cars the roof rolls into a long raked windscreen, a skirt drops over the coupler, and a superellipse face closes the nose. Every vertex carries livery coordinates (U: metres along the car, then inwards across the face; V: floor centre to roof centre, mirrored so the livery is symmetrical).
- `src/three/livery.js`: the livery is painted in those coordinates as a canvas texture (colour, plus clear coat/roughness/metalness and a lamp glow map), so every edge stays smooth over the curves. Pearl-white body, a deep blue sweep from the roof down the sides of the nose and round the face, a dark wraparound windscreen above a white nose cone, raked lamp housings, and two thin stripes (blue for Bengaluru, orange for Chennai). No operator livery, logo or lettering. Caption it "Illustrative 3D model".
- `src/three/buildStudio.js`: the showroom from main's look: reflective floor (a `Reflector` under a gloss layer, desktop only), black track channel, white walls with light coves, spotlight ceiling, rounded portals with lit edges, and the Civic Square / Terminus signs. `studioEnvironment()` builds the light-strip environment the paint and glass reflect, one for each theme.
- `src/three/MetroScene.js`: renders on demand only. The world is in metres under one root scaled by 1/3; camera shots are in scene units, and `shiftY` slides the picture down by a fraction of the screen (the narrow opening frame uses it to drop the train into the gap below the scores).
- `src/three/choreography.js` owns the ride. Every `[data-ride-stop]` is a station: the train brakes into it, edges forward while it is pinned, and pulls away when it ends. Each stop gets its own camera shot (chapter cards wide, stations close, never the same twice in a row). The train arrives at Civic Square with its doors open, and at the Terminus for the verdict.
- The train is always the centre of the screen: every shot targets it, and text sits above, below and to the sides of it, never over it.
- Less information, all of it important. The story is `src/sections/Ride.jsx`: three chapter cards and eight stations, one scored round each, built from `src/data/beats.js` (which reads `ROUNDS`/`CITIES`; the only writing is each station's question). Detail tables and charts live in the `DataRoom`, closed by default.
- Station choreography: the question's two halves travel in from opposite edges of the screen and meet, Bengaluru brakes in from the left and Chennai from the right (speed streak shrinking behind each), values settle with a departure-board flip (`FlapText`, real value in an `sr-only` span), the leader is stamped and the other side steps back, the note opens from the centre, then everything pulls back out the way it came.
- Scenes are pinned and scrubbed at every width whenever the screen is tall enough (`PINNED` in `src/lib/motion.js`, shared by `Ride`, `choreography` and `RideHud`). On wide screens the city cards flank the train; on narrow ones the question sits above it and the cards below. Short screens (phones on their side) get the same arrivals as the page scrolls.
- Story chrome: `LineMap` (stops sit where chapters start) and `RideHud` (where you are, plus the score so far, counting only rounds already revealed on screen).
- Three.js loads after first paint. Without WebGL the page has no train, and every figure is still there.

## Motion

Stack: **GSAP + ScrollTrigger** for choreography, **Lenis** as the only smooth-scroll engine (`src/lib/smoothScroll.js`). Pace is slow on purpose: long pins (stations 260%, chapter cards 170%), scrub 1.2–1.5, Lenis lerp 0.075, so every element arrives, holds long enough to read, and leaves. `prefers-reduced-motion` is the master switch: no Lenis, no scrub, a still train frame, no word reveals.

- Text and information arrive from the sides, tied to the scroll so the reader sets the pace: `SplitWords` brings a heading's first half in from the left edge and its second half from the right (full text stays in the accessible name), and `sideReveal()` (`src/lib/sideReveal.js`) scrubs every block in a sheet in from the side it sits on. Use explicit `fromTo` tweens, not `from`, so React's double-mount never leaves an element stuck at its start position.
- Scroll-linked values go through ScrollTrigger or `--scroll`. Never `setState` in a scroll handler.
- Section-level state (active nav link, active battle) uses `IntersectionObserver`.
- No ambient loops (pulses, pings, glows).
- Scores are the real number in the DOM and visible on first paint.

## Do not

- Official BMRCL/CMRL logos. The train is captioned "Illustrative 3D model".
- Fake telemetry (speed readouts, chassis specs) or any figure not in `overview.js`
- Extra typefaces beyond the three above
- Render `null` as `0`: use `fig()` / `UNAVAILABLE` ("Not yet announced")
- A third fill colour "for highlight" on charts

## Verify

Desktop, a ~730px tablet and a ~390px phone, in both themes. Keyboard through the nav and the mobile menu (`:focus-visible`, Escape). First paint shows 5–3. Reduced motion freezes the train. `npm run build` passes.
