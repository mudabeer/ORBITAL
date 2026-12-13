# Phase 1: Project Scaffold & Cinematic 3D Earth — Requirements

## 1. Overview & Alignment
Phase 1 establishes the ORBITAL frontend foundation and delivers Earth as a realistic, interactive 3D centerpiece inside a minimal dark viewport shell.

- **Mission alignment ([specs/mission.md](file:///home/mohammad-mudabeer/cs/projects/ORBITAL/specs/mission.md)):**
  - *Cinematic Minimalism:* Full-bleed dark space canvas with a subtle, uncluttered title/header and zero sci-fi clutter.
  - *Architectural Discipline:* Establish clean module boundaries (`src/scene/`, `src/components/`) without premature abstraction or unnecessary dependencies.
- **Tech stack alignment ([specs/tech-stack.md](file:///home/mohammad-mudabeer/cs/projects/ORBITAL/specs/tech-stack.md)):**
  - TypeScript (strict), React, Vite, Tailwind CSS, Three.js, React Three Fiber (R3F), and `@react-three/drei`.

## 2. Functional Requirements

### 2.1 Project Scaffold
- Initialize a Vite + React + TypeScript project at the repository root with strict TypeScript configuration (`tsconfig.json`).
- Configure Tailwind CSS for dark-mode utility styling.
- Configure ESLint for TypeScript and React hooks/refresh rules.
- Establish the top-level directory structure:
  - `public/textures/` — Bundled, offline-ready Earth textures.
  - `src/scene/` — R3F / Three.js 3D scene components.
  - `src/components/` — Minimal dark HUD / viewport shell components.

### 2.2 Bundled Earth Textures
- Bundle lightweight, open-source/public-domain Earth textures in `public/textures/` so the app renders offline with zero external CDN dependencies:
  - Day surface albedo texture (`earth_day.jpg` or `.png`)
  - Night city-lights texture (`earth_night.jpg` or `.png`)
  - Specular/ocean mask or bump/normal detail (`earth_specular.jpg`, `earth_bump.jpg` or combined)
- Ensure textures load reliably via Vite's static `public/` serving and have reasonable file sizes for fast initial load.

### 2.3 3D Earth, Coordinate Alignment & Real-Time Day/Night Shader
- Render a 3D Earth sphere centered at the origin `(0, 0, 0)` with a normalized unit radius (`EARTH_RADIUS = 1`, representing `6371 km` mean Earth radius so future `src/orbital/` coordinates scale 1:1).
- Align the sphere's UV/rotation to the Earth-Centered Fixed (ECF) frame:
  - `+Y` = North Pole (`+90°` lat)
  - `+X` = Prime Meridian & Equator (`0°` lat, `0°` lon)
  - `-Z` = `90° E` & Equator (`0°` lat, `+90°` lon)
- Compute the real-time solar direction vector (`uSunDirection`) from the current UTC `Date` (solar declination from day-of-year axial tilt + subsolar longitude from UTC hours).
- Implement a custom GLSL day/night shader material that:
  - Blends the day surface texture and night city-lights texture smoothly across the twilight terminator based on `uSunDirection`.
  - Applies specular highlights on ocean surfaces on the sunlit side using the specular mask.
  - Incorporates subtle terrain relief/shading from the bump map.
- Render a subtle atmospheric Fresnel rim glow around the Earth limb using a slightly larger atmosphere shell.

### 2.4 Space Environment & Camera Controls
- Render a subtle starfield background (`@react-three/drei` `Stars` or lightweight point cloud) that frames the Earth without overpowering it.
- Configure `OrbitControls` from `@react-three/drei`:
  - Smooth damping enabled.
  - Rotate and zoom enabled; pan disabled (or constrained) to keep Earth centered.
  - Sensible `minDistance` and `maxDistance` bounds so the user cannot clip inside the Earth or lose it in deep space.

### 2.5 Minimal Dark Viewport Shell (Responsive)
- Full-bleed `100vw × 100dvh` WebGL canvas with a deep-space dark background (`#03060d`), `touch-action: none`, and `overscroll-behavior: none` so touch gestures go directly to `OrbitControls`.
- Responsive camera framing so the Earth globe fits cleanly without horizontal clipping on narrow portrait mobile screens as well as wide desktop viewports.
- Subtle, non-intrusive floating header/title overlay (`ORBITAL` + brief tagline/status + device-appropriate control hint) with safe-area padding and `pointer-events-none` on the overlay container.

## 3. Non-Goals (Out of Scope for Phase 1)
- SGP4 orbital math, `satellite.js` integration, or `src/orbital/` module (Phase 2).
- ISS or any satellite markers, orbit trajectories, or telemetry panels (Phases 2–3).
- CelesTrak Express proxy/cache server (`server/`) (Phase 4).
- Satellite Explorer, search, favorites, or country border overlays (Phase 5).

