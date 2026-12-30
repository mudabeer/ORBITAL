# Changelog

All notable changes to **ORBITAL** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Security hardening and validation across `server/index.ts`, `server/celestrakCache.ts`, and `server/redis.ts`: per-IP rate limiting on `/api/*` and `/api/gemini`, request timeouts for CelesTrak (`10s`) and Gemini (`15s`), Redis-backed Gemini response caching, strict `name` and `group` query validation with prompt isolation (`system_instruction`), security headers, `Vary: Origin` with `403` rejection for disallowed origins, graceful `SIGTERM`/`SIGINT` shutdown, `PORT` validation, in-memory CelesTrak cache fallback, and upstream JSON shape validation.
- Split server TypeScript checking into `tsconfig.server.json` and configured Node globals for `server/**/*.ts` in `eslint.config.js`.
- Security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`) in `vercel.json`, and `GEMINI_API_KEY` plus `npm ci` build command in `render.yaml`.
- Optional satellite research endpoint (`GET /api/gemini`) powered by `@google/genai` when `GEMINI_API_KEY` is configured.
- Deployment configuration files (`render.yaml`, `vercel.json`) with `CORS_ORIGIN` support.

### Changed
- Smooth ref-driven 3D simulation clock updates (`SimulationClockDriver` in `src/scene/SpaceScene.tsx`) with timestamp-guarded propagation across `Earth.tsx`, `SatelliteSwarm.tsx`, `SelectedSatelliteMarker.tsx`, `OrbitPath.tsx`, and `CameraFollowController`.
- `OrbitPath.tsx` now throttles recomputation to 5-second simulation-time intervals and renders directional cones with a single `InstancedMesh`.
- `SatelliteSwarm.tsx` now preserves its `InstancedMesh` across selection changes and captures hovered/focused tooltip positions inside the single propagation loop.
- `SatelliteExplorer.tsx` now uses semantic `<ul>`/`<li>` markup and coordinates mobile open state with `SimulationControls.tsx` and `TelemetryHud.tsx`.
- `SimulationControls.tsx` now supports `ArrowUp`/`ArrowDown`/`Escape` navigation, outside click dismissal, and explicit `type="button"` attributes.
- `Navbar.tsx` now resets view state via SPA callback instead of full-page reload and removes the unused `onThemeToggle` prop.

### Fixed
- Inverted atmosphere day/night lighting and hard outer silhouette edge in `src/scene/Earth.tsx`.
- Normal-map tangent frame `NaN` hazard in `src/scene/Earth.tsx` by differentiating `vWorldPos` and clamping `inversesqrt`.
- UTC normalization for OMM `EPOCH` strings lacking a timezone suffix in `src/orbital/propagate.ts`.
- `connectRedis()` race condition during concurrent/reconnecting calls in `server/redis.ts`, and `inFlight` deduplication ordering in `server/celestrakCache.ts`.
- Prevented saved favorites from being wiped on API fallback and moved `localStorage` writes out of state updaters in `src/App.tsx`.
- Re-enabled mobile pinch-to-zoom by updating `index.html` viewport meta and scoping `touch-action: none` to the 3D canvas.
- Preserved rewind direction across pause/play and exited `LIVE` mode when selecting non-1× rates in `src/orbital/simulationClock.ts`.
- Rethrew `AbortError` and validated `groupEntry.group` in `src/services/satelliteService.ts`.
- Guarded `formatUtcTime` and `formatEpoch` against invalid timestamps in `src/components/TelemetryHud.tsx`.
- Fixed `OrbitalIntro.tsx` to react to mid-intro `prefers-reduced-motion` changes and removed unnecessary `aria-live="polite"`.
- Removed duplicate `EARTH_RADIUS_KM` constant in `src/scene/constants.ts`.

### Removed
- Unused `ORBITAL-Intro-Animation/`, `server/redisCacheTest.ts`, `server/AI/`, `src/components/ViewportHeader.tsx`, unused `deleteCache` export in `server/redisCache.ts`, unused CSS rules in `src/components/OrbitalIntro.css`, and duplicate `dotenv` import in `server/redis.ts`.

## [0.6.0] - 2026-12-29

### Added
- **Phase 6 — Simulation Time:**
  - Central simulation clock (`src/orbital/simulationClock.ts`) with live sync, play, pause, rewind, fast-forward, and selectable `1×`, `10×`, `60×`, `100×`, and `1000×` rates.
  - `SimulationControls` HUD (`src/components/SimulationControls.tsx`) synchronized with satellite propagation, orbit sampling, telemetry, and the Earth day/night terminator.

## [0.5.0] - 2026-12-26

### Added
- **Phase 5 — Satellite Explorer, Geographic Context & Polish:**
  - Satellite Explorer (`src/components/SatelliteExplorer.tsx`) with search, category filters, local favorites, orbit visibility toggle, and accessible marker tooltips.
  - Bundled Natural Earth 1:10m boundary overlay (`src/scene/boundaryGeometry.ts`, `src/scene/data/natural-earth-10m-boundaries.json`).
  - Cinematic opening animation (`src/components/OrbitalIntro.tsx`, `src/components/OrbitalIntro.css`) with skip/`Escape` and `prefers-reduced-motion` support.

## [0.4.0] - 2026-12-26

### Added
- **Phase 4 — CelesTrak Proxy/Cache & Multi-Satellite Tracking:**
  - Feature specification (`specs/2026-12-13-celestrak-multi-satellite/`).
  - Express proxy and Redis-backed 2-hour TTL / 24-hour retention cache (`server/index.ts`, `server/celestrakCache.ts`, `server/redis.ts`, `server/redisCache.ts`) with single-flight deduplication, stale-on-error fallback, 150-satellite `starlink` cap, `GET /api/health`, `GET /api/satellites`, and Vitest unit tests (`server/__tests__/celestrakCache.test.ts`).
  - Client satellite data service (`src/services/satelliteService.ts`), instanced renderer (`src/scene/SatelliteSwarm.tsx`), generalized `SelectedSatelliteMarker.tsx`, `DataStatusBadge.tsx`, and `Navbar.tsx`.

## [0.3.0] - 2026-12-17

### Added
- **Phase 3 — Orbit Path, Camera Follow & Telemetry HUD:**
  - Orbit trajectory arc rendering (`src/scene/OrbitPath.tsx`), camera follow controller, and `TelemetryHud.tsx`.

## [0.2.0] - 2026-12-13

### Added
- **Phase 2 — Pure Orbital Math Module & ISS Marker:**
  - Feature specification (`specs/2026-12-13-orbital-math-iss-marker/`).
  - Pure TypeScript orbital math module (`src/orbital/`) using `satellite.js`, bundled ISS OMM fallback (`src/data/iss-omm.json`), and Vitest unit tests (`src/orbital/__tests__/`).
  - Initial 3D ISS marker (`src/scene/IssMarker.tsx`, later generalized to `src/scene/SelectedSatelliteMarker.tsx`).

## [0.1.0] - 2026-12-13

### Added
- **Phase 1 — Project Scaffold & Cinematic 3D Earth:**
  - Initialized Vite + React + TypeScript + Tailwind CSS + React Three Fiber + Drei + Three.js foundation (`package.json`).
  - Interactive 3D Earth globe (`src/scene/Earth.tsx`) with day/night textures, normal/specular detail, atmospheric Fresnel rim glow, starfield background (`src/scene/SpaceScene.tsx`), and smooth `OrbitControls`.
  - Minimal dark viewport shell and header (`src/App.tsx`, `src/components/ViewportHeader.tsx`).
  - Project constitution, roadmap, and tech-stack specs (`specs/mission.md`, `specs/roadmap.md`, `specs/tech-stack.md`).

