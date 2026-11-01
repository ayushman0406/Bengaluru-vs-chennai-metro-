---
name: metro-editorial-ui
description: >
  Editorial design system for the Bengaluru vs Chennai Metro tracker.
  Use when changing UI, layout, Tailwind, typography, charts, cards, nav, restyling,
  or when asked to make the site look more professional. Slash command: /metro-editorial-ui.
---

# Metro editorial UI

Quiet data journalism in light and dark. Type and numbers do the work. The train photo is the one decorative element.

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
- No `backdrop-blur` except the sticky nav.

## Motion

`prefers-reduced-motion` is the master switch. Allowed: one-shot reveal, one-shot bar grow, the battle `swap-in`, and the scroll-linked train.

- Scroll-linked visuals read `--scroll` (written once per frame by `useScrollVar`). Never `setState` in a scroll handler.
- Section-level state (active nav link, active battle, train receding) uses `IntersectionObserver`.
- No ambient loops (pulses, pings, glows).
- Scores are the real number in the DOM and visible on first paint.

## Do not

- Official BMRCL/CMRL logos. The train is captioned "Illustrative image".
- Fake telemetry (speed readouts, chassis specs) or any figure not in `overview.js`
- Extra typefaces beyond the three above
- Render `null` as `0`: use `fig()` / `UNAVAILABLE` ("Not yet announced")
- A third fill colour "for highlight" on charts

## Verify

Desktop and ~375px mobile, in both themes. Keyboard through the nav and the mobile menu (`:focus-visible`, Escape). First paint shows 5–3. Reduced motion freezes the train. `npm run build` passes.
