# ADR 0002: Lighthouse theme, day / night, vanilla three.js hero

Status: accepted (supersedes the hero scene in ADR 0001)

## Context

The site is being re-themed around a lighthouse. The home hero is an interactive, game-like lighthouse scene, and every other page shares the same look. The theme follows the visitor's real-world time of day.

## Decision

- **Theme:** `data-theme="day" | "night"` on `<html>`. A head script (`src/lib/theme.ts`) runs before first paint: a saved choice wins, otherwise local hours 06:00 to 18:59 are day. All colours are CSS variables in `globals.css`. `ThemeToggle` (`data-testid="time-toggle"`) is in the header on every page.
- **Backdrop:** `SeaBackdrop` is a CSS-only sky, sea, stars and small sweeping lighthouse behind all pages.
- **Hero:** the scene is built from code with vanilla `three` (`src/components/home/lighthouse/`), with no model or texture files. The existing tiering, lazy loading, FPS downgrade and poster fallback in `hero-scene.tsx` are kept.
- **Game:** three ships circle the island. Sweeping the beam over one scores a point; clicking the lamp speeds up the beam.
- **Scroll safety:** wheel zoom needs Ctrl / ⌘, so scrolling the page never gets captured by the canvas.
- **Removed:** `@react-three/fiber`, `drei`, `postprocessing` and the old code-to-software hero. They were only used by that hero.

## Alternatives

Keep react-three-fiber (more weight for a scene with no post-processing); a pre-made glTF model (adds assets and a loader).

## Consequences

- Smaller lazy chunk than ADR 0001's 297 KB (no postprocessing, fiber or drei); re-measure with `next build`.
- Day / night colours must be checked for contrast whenever a colour is added.
