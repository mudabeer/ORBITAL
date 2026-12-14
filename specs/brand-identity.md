# ORBITAL — Brand Identity (Concept 01: Orbital Ring)

> **Explore Earth. Track Beyond.**

## 1. Logo Assets (`public/brand/` & `public/favicon.svg`)
All finalized vector marks use an `80×80` `viewBox` and are stored in `public/brand/`:

| Asset | File | Usage |
|---|---|---|
| Dark Space Mark | `public/brand/orbital-mark-dark.svg` | Primary mark on dark space surfaces (`#050B14`, `#03060d`), used in `src/components/Navbar.tsx` and `src/components/OrbitalIntro.tsx` |
| Light Surface Mark | `public/brand/orbital-mark-light.svg` | Primary mark on light surfaces (`#F4F7FB`, `#FFFFFF`) |
| Mono Positive | `public/brand/orbital-mark-mono-dark.svg` | Single-color dark (`#050B14`) for light print/documents |
| Mono Reversed | `public/brand/orbital-mark-mono-light.svg` | Single-color light (`#F4F7FB`) for dark overlays |
| Browser Favicon | `public/favicon.svg` | Simplified high-contrast mark for 16px–32px browser tabs (linked in `index.html`) |

## 2. Color System
| Token | Hex | Role |
|---|---|---|
| Deep Navy | `#071525` | Primary planet & light-mode text |
| Near-Black | `#050B14` | Dark space background & mono positive |
| Electric Cyan | `#28D7F2` | Crescent orbit, active beacon & live status dot |
| Satellite Blue | `#287BFF` | Back orbital arc & limb accent |
| Space White | `#F4F7FB` | Light ground & reversed planet/mono |

## 3. Typography & Clearspace
- **Wordmark (`ORBITAL`):** `Plus Jakarta Sans`, ExtraBold (`800`), `0.13em`–`0.22em` tracking, uppercase.
- **Tagline / Telemetry Mono:** `JetBrains Mono`, Medium (`500`), uppercase with wide tracking (`0.12em`–`0.18em`).
- **UI Body:** `Inter` (`400`, `500`, `600`).
- **Clearspace:** Maintain at least `0.5x` padding around lockups, where `x` equals the planet sphere radius.
- **Minimum Digital Sizes:** `16px` favicon, `24px` UI icon, `56px–64px` app icon tile.

## 4. Cinematic Opening Intro (`src/components/OrbitalIntro.tsx`)
- Renders above the live 3D Earth dashboard on `#03060d` using `public/brand/orbital-mark-dark.svg` with an orbital-path light pulse and cyan/blue (`#28D7F2` / `#287BFF`) sweep.
- Coordinates its ~4.8s fade-out with `SpaceScene` readiness (`onReady`), supports `SKIP INTRO` / `Escape`, and respects `prefers-reduced-motion`.

