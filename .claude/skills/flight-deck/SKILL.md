---
name: flight-deck
description: Art direction and 3D engineering rules for this fighter-cockpit portfolio. Use before changing any section, the HUD, the boot screen, or anything under src/components/scenes.
---

# Flight Deck — house rules

The site is one continuous sortie: a fighter at dusk above a cloud sea. The
camera starts in the cockpit, climbs out through the canopy as the hero
un-pins, and the sun sets to night across the scroll. Each section is a
waypoint; the aircraft banks to a new heading (28° per section) between them.

## Art direction (do not drift)

- Palette: graphite `#08090b` / bone `#ece7de`, ONE accent `#ff5f1f`
  (afterburner). HUD symbology `#ffb27a` lives only inside the canvas.
  Never add a second DOM accent hue, gradients-as-decoration, or glows.
- Type: Big Shoulders (display, uppercase, 800 vs 100 weight contrast),
  Archivo (body), Martian Mono (labels/readouts only). Never Inter, Geist,
  Space Grotesk.
- Layout: editorial 12-col grid, hairline rules (`border-line`), left-aligned.
  No cards-with-shadows, no pill chips, no centered hero, no emoji.
- Copy: only facts from `src/data/portfolio.json`. No invented metrics or
  claims. Aviation vocabulary in labels only (WP, STA, M-01) — body copy
  stays plain English.
- Motion: one entrance per block (`Reveal`, `RevealText`, `CountUp`), ease
  `[0.16, 1, 0.3, 1]`. Respect `prefers-reduced-motion` everywhere.

## 3D architecture

- One fixed `<Canvas>` (`FlightDeck`) behind all DOM; content is `z-10`.
- DOM → scene via the mutable `flightState` object, written in a rAF loop.
  Never put per-frame values in React state or zustand.
- Mutate in `useFrame`; never `setState` inside it.
- Shared `atmosphere` uniforms drive sky + clouds; update them in one place.
- Canvas events come from `document.body` (`eventSource`) so MFDs stay
  clickable beneath the DOM layer.
- MFD and HUD are canvas textures; redraw only when dirty or at ≤30 fps.
- Failure modes must degrade to `.sky-fallback`: error boundary, WebGL
  unavailable, and `webglcontextlost` all call `setWebglFailed()`.
- GPU budget: dpr ≤1.5 desktop / ≤1.25 touch, MSAA 2× (0 on low tier),
  `PerformanceMonitor` drops to low tier. No HDRI downloads — Lightformers.

## Sound

- `src/lib/cockpitAudio.ts` synthesises everything (engine, wind, click) —
  no audio files. Off by default; the opt-in persists in localStorage and
  only starts on a click/keypress (autoplay rules). Suspended when hidden.
- Navigation clicks come free via `scrollToSection`. Don't add hover
  sounds or anything that plays without the visitor opting in.

## Interaction layer

- `TargetCursor` (fine pointers only): brackets lock onto `a[href]`,
  `button`, `[role=option]` and `[data-lock]` (its value becomes the tag),
  and onto MFDs via the `pointer` cursor the scene sets on `<body>`. Targets
  wider than 70vw or taller than 50vh don't lock. Touch keeps native input.
- `DecryptText` is for mono labels only (section labels, M-0X codes). Never
  on body copy or display headings — those use `RevealText`.
- `CommandPanel` (Ctrl/⌘ K or `/`): waypoints, case files, comms, systems.
  Keys 0–6 fly to waypoints on home. New site-wide actions belong here.
- `.btn` hover is a bottom-up fill sweep; don't add per-button hover colours.
- Ideas weighed and rejected (house rules): spotlight / border-beam cards
  (glow), marquees, hover sounds, React's experimental `<ViewTransition>`
  (needs the experimental React channel — not worth the R3F risk).

## Pointer events

MFDs ignore presses on DOM controls and anything after the climb-out
(`blockedByDom` in `Cockpit.tsx`) — three.js raycasts invisible meshes, so
any new interactive mesh needs the same guard.

## Content model

Edit `src/data/portfolio.json`. Projects may add `video` + `poster`
(`/public/videos/<id>.mp4|.jpg`) to replace the live canvas footage, and
`links: [{label, href}]`.

## Case pages (`/missions/[id]`)

One static page per project, built from the same JSON: `description` is the
lead, `details` holds the résumé bullets verbatim-ish (facts only), and the
M-0X code comes from `missionCode()` so home and case pages always agree.
Case pages carry no WebGL — the `.case-sky` gradient stands in for the
cockpit. Unmounting the Canvas loses its context on purpose; FlightDeck only
treats a context loss as a failure while the canvas is still in the
document. Links back to home use `/#missions`; `HashLanding` flies there
once the preflight screen has cleared.

## Verify before calling anything done

```
npx tsc --noEmit
npm run lint
npm run build
```

Then preview at 1440×900 and 375×812: hero text must not overlap the MFDs,
no horizontal overflow, no console errors.
