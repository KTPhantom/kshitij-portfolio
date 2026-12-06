# Flight Deck — Design Document

Portfolio of Kshitij Tripathi, built as one continuous fighter sortie.
Working rules for contributors (human or Claude) live in
`.claude/skills/flight-deck/SKILL.md`; this file explains the why.

## Concept

The visitor boots the jet (preflight checklist), sits in the cockpit at dusk
above a cloud sea, and climbs out through the canopy as they scroll. Each
section is a waypoint (WP 01–06); the aircraft banks onto a new heading
between them while the sun sets to night. The finale (Comms) opens up to the
stars. The cockpit MFDs are real navigation: click a NAV row, a radar contact
or an OSB legend to fly to that section.

## Art direction

What keeps it from reading as generated: one accent, a strict type system,
editorial grid and hairlines, copy restricted to résumé facts, and motion that
belongs to the fiction (heading changes, climb-out) instead of decoration.

- **Palette** — graphite `#08090b`, bone `#ece7de`, one accent `#ff5f1f`
  (afterburner). HUD symbology amber `#ffb27a` exists only inside WebGL
  textures.
- **Type** — Big Shoulders (display; 800 vs 100 weight contrast for the
  name), Archivo (body), Martian Mono (instrument labels and readouts).
- **Texture** — animated film grain, bloom on HDR sun and HUD only, vignette,
  AgX tone mapping.
- **Language** — aviation vocabulary in labels only (WP, STA, M-01, "Flight
  log"); body copy stays plain English.

## Structure

| WP | Section | Content |
|----|---------|---------|
| 00 | Cockpit (hero) | Name, tagline, CTAs; pinned for one viewport while the camera climbs out |
| 01 | Dossier | Bio, spec sheet, four count-up metrics |
| 02 | Systems | Skills as 9 hardpoint stations |
| 03 | Missions | 3 featured case files with live canvas footage (or video), 5 debrief rows |
| 04 | Flight log | Experience, then Leadership & community |
| 05 | Credentials | Education + certifications |
| 06 | Comms | Oversized email, copy button, channels, résumé |

## Performance & accessibility

- One fixed canvas; DOM sections are server components with client islands.
- dpr ≤1.5 desktop / ≤1.25 touch, 2× MSAA (0 on low tier),
  `PerformanceMonitor` downgrades; Lightformer environment, no HDRI fetch.
- Any WebGL failure or context loss falls back to a CSS sky.
- Reduced motion: no Lenis, no parallax/gusts/cloud travel, reveals become
  fades, canvas footage renders a single frame.
- Skip link, focus-visible rings, focus moves to the target section on nav,
  canvas is `aria-hidden`, count-ups expose the real value to screen readers.

## Data

Single source: `src/data/portfolio.json`, derived from
`Kshitij_Tripathi_MASTER_Resume_New.pdf`. Update the JSON when the résumé
changes; nothing else hard-codes résumé facts.
