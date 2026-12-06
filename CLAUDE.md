@AGENTS.md

## Project

3D fighter-cockpit portfolio (Next.js 16 App Router + React Three Fiber).
Read `DESIGN.md` for intent and the `flight-deck` skill for house rules
before changing sections, the HUD or anything in `src/components/scenes`.
Résumé facts come only from `src/data/portfolio.json`.

## Verify before calling work done

```
npx tsc --noEmit
npm run lint
npm run build
```

Then check the preview (`.claude/launch.json` → `fighter-portfolio`) at
1440×900 and 375×812. If `next dev` crashes while compiling, delete `.next`
and restart — a corrupted Turbopack cache is the usual cause.
