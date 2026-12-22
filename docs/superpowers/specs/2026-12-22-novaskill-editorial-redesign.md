# Short Design Spec: NovaSkill AI Studio Editorial Redesign

**Date:** 2026-12-22  
**Status:** Approved by user  
**Reference:** Digital Alpaca Swiss AI Studio editorial aesthetic (`#E8ECF2` cool studio canvas, pure `#FFFFFF` rounded `24px` cards, Neo-Grotesk display + monospace micro-copy, coral `#FA846B` pills & thin horizontal dividers, single `#DDF992` lime accent highlight, sculpted 3D pearl-coral fluid art).

## Scope & Constraints
- Preserve 100% of verified NovaSkill data, 6-block executive structure, all 4 required functional interactives, 17+ passing unit tests, and zero-overflow `360px` responsiveness.
- Add minimal sticky top navbar with geometric NovaSkill mark, functional anchor links (`Поток`, `Аутсорс`, `Воронка`, `Штат`, `План`), and coral pill CTA (`Показать рекомендацию`).
- Generate 4 cohesive 3D glossy pearl-coral abstract sculptural artworks stored locally in `assets/` (optimized PNG/WebP, relative `./assets/...` paths for GitHub Pages subpath):
  - Hero centerpiece (`assets/hero-sculpture.png`) with gentle float + scroll parallax.
  - 3 card artworks (`assets/art-flow.png`, `assets/art-evening.png`, `assets/art-team.png`) loaded lazily on scroll via `IntersectionObserver` (`data-src` + `loading="lazy"` + shimmer placeholder → sharp fade/scale reveal).
- Add smooth scroll-reveal choreography (`IntersectionObserver`), animated metric/bar transitions on interactive controls, and full `prefers-reduced-motion` support.
- Update SVG charts (`src/charts.js`) to harmonize with the coral/charcoal/ice palette.
- Publish updated assets & code to `eggarys/novaskill-sales-report` (`main`) so live GitHub Pages URL updates cleanly.
