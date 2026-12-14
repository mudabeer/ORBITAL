# Changelog

All notable changes to **ORBITAL** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Phase 2 feature specification (`specs/2026-12-13-orbital-math-iss-marker/`) for pure SGP4 orbital math module (`src/orbital/`) and real-time ISS 3D marker.
- `satellite.js` and `vitest` dependencies with `test` / `test:watch` scripts in `package.json`.
- Pure TypeScript orbital math module (`src/orbital/`) with OMM parsing, SGP4 propagation, ECI orbital speed calculation, and ECF/geodetic-to-scene coordinate transforms.
- Bundled real CelesTrak ISS OMM fallback dataset (`src/data/iss-omm.json`).
- Vitest unit tests (`src/orbital/__tests__/`) covering coordinate transforms, OMM validation, and SGP4 propagation bounds.
- Real-time 3D ISS beacon with pulsing halo and WebGL `<Billboard>` + `<Text>` `ISS` label (`src/scene/IssMarker.tsx`), mounted in `src/scene/SpaceScene.tsx`.
- Configured ES worker format in `vite.config.ts` for `satellite.js` v7 bundling.
- Cinematic opening animation (`src/components/OrbitalIntro.tsx`, `src/components/OrbitalIntro.css`) using the approved Orbital Ring mark (`public/brand/orbital-mark-dark.svg`), orbital-path light pulse, cyan/blue light sweep, `ORBITAL` wordmark & tagline, `SKIP INTRO` / `Escape` support, `prefers-reduced-motion` support, and mobile-responsive `#03060d` styling.

### Changed
- Coordinated intro fade-out with 3D Earth texture/frame readiness via `onReady` / `SceneReadyNotifier` in `src/scene/SpaceScene.tsx` and integrated `OrbitalIntro` into `src/App.tsx` with a per-load replay guard.

## [0.1.0] - 2026-12-13

### Added
- **Phase 1 — Project Scaffold & Cinematic 3D Earth:**
  - Initialized Vite + React + TypeScript + Tailwind CSS + React Three Fiber + Drei + Three.js foundation (`package.json`).
  - Interactive 3D Earth globe (`src/scene/Earth.tsx`) with day/night textures, normal/specular detail, atmospheric Fresnel rim glow, starfield background (`src/scene/SpaceScene.tsx`), and smooth `OrbitControls`.
  - Minimal dark viewport shell and header (`src/App.tsx`, `src/components/ViewportHeader.tsx`).
  - Project constitution, roadmap, and tech-stack specs (`specs/mission.md`, `specs/roadmap.md`, `specs/tech-stack.md`).

