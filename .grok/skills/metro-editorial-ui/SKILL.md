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

- `src/three/buildTrain.js`: a generic three-car set modelled in metres (21 m cars, 2.88 m wide). Each body is one lofted shell (rounded cross-section swept along the car, sculpted into a raked nose with a rounded edge and flat face). The three-pane wraparound windscreen, black edge and stripes are painted onto the shell as material regions; the face panel, swept LED lamps, buffer pods, windows, sliding doors, roof pods, bogies and gangways are separate parts. Polished chrome steel. One blue and one orange stripe; no operator livery. Caption it "Illustrative 3D model".
- `src/three/buildStudio.js`: the showroom from main's look: reflective floor (a `Reflector` under a gloss layer, desktop only), black track channel, white walls with light coves, spotlight ceiling, rounded portals with lit edges, and the Civic Square / Terminus signs. `studioEnvironment()` builds the light-strip environment the chrome reflects, one for each theme.
- `src/three/MetroScene.js`: renders on demand only. The world is in metres under one root scaled by 1/3; camera shots are in scene units.
- `src/three/choreography.js` owns the ride. Every `[data-ride-stop]` is a station: the train brakes into it, edges forward while it is pinned, and pulls away when it ends. Each stop gets its own camera shot (chapter cards wide, stations close, never the same twice in a row). The train arrives at Civic Square with its doors open, and at the Terminus for the verdict.
- The train is always the centre of the screen: every shot targets it, and text sits above, below and to the sides of it, never over it.
- Less information, all of it important. The story is `src/sections/Ride.jsx`: three chapter cards and eight stations, one scored round each, built from `src/data/beats.js` (which reads `ROUNDS`/`CITIES`; the only writing is each station's question). Detail tables and charts live in the `DataRoom`, closed by default.
- Station choreography: the question assembles from both edges, Bengaluru brakes in from the left and Chennai from the right (speed streak shrinking behind each), values settle with a departure-board flip (`FlapText`, real value in an `sr-only` span), the leader is stamped and the other side steps back, the note opens from the centre, then everything pulls back out the way it came.
- Story chrome: `LineMap` (stops sit where chapters start) and `RideHud` (where you are, plus the score so far, counting only rounds already revealed on screen).
- Three.js loads after first paint. Without WebGL the page has no train, and every figure is still there.

## Motion

Stack: **GSAP + ScrollTrigger** for choreography, **Lenis** as the only smooth-scroll engine (`src/lib/smoothScroll.js`). Pace is slow on purpose: long pins (stations 260%, chapter cards 170%), scrub 1.2–1.5, Lenis lerp 0.075, so every element arrives, holds long enough to read, and leaves. `prefers-reduced-motion` is the master switch: no Lenis, no scrub, a still train frame, no word reveals.

- Text and information arrive from the sides: headings sweep in word by word via `SplitWords` (full text stays in an `sr-only` span), and `sideReveal()` (`src/lib/sideReveal.js`) scrubs every block in a sheet in from the side it sits on. Use explicit `fromTo` tweens, not `from`, so React's double-mount never leaves an element stuck at its start position.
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

Desktop and ~375px mobile, in both themes. Keyboard through the nav and the mobile menu (`:focus-visible`, Escape). First paint shows 5–3. Reduced motion freezes the train. `npm run build` passes.
