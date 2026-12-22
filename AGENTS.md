# Agent notes

This is a civic data-journalism page, not a dashboard and not a game.

- UI work: follow `.grok/skills/metro-editorial-ui/SKILL.md`.
- Never invent a missing figure. Render `null` as **Not yet announced**, never as `0`.
- No official BMRCL or CMRL logos.
- Curated numbers live in `metro-tracker/web/src/data/overview.js`. The server in `metro-tracker/server` generates its baseline from it (`npm run seed`), so edit that file, never the generated `seed.json` or `costs.json`. Scrapers only flag figures for review; they never change one.
- `npm run review` in `metro-tracker/server` lists what the sources now say that the page does not. Check a difference against a second source, then put it to the user: accepting or keeping it is their decision, because the page tells readers that a person approved every change.
