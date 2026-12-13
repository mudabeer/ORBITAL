# Phase 2: Pure Orbital Math Module & ISS Marker — Validation Criteria

**Date:** 2026-12-13  
**Branch:** `feat/orbital-math-iss-marker`

---

## 1. Automated Tests (`npm test`)
- [x] `vitest run` executes and passes 100% of tests in `src/orbital/__tests__/`.
- [x] Coordinate transform tests verify exact axis alignment with `src/scene/constants.ts`:
  - `+Y = North Pole`
  - `+X = 0° lon (Prime Meridian)`
  - `-Z = +90° E lon`
- [x] ISS SGP4 propagation tests verify realistic LEO altitude (`380–460 km`), inclination-bounded latitude (`|lat| <= 52°`), speed (`7.4–7.9 km/s`), and period (`~92–93 min`).

## 2. Architecture & Static Checks
- [x] `src/orbital/` contains **zero** imports from `three`, `@react-three/*`, or `react`.
- [x] `npm run build` (`tsc --noEmit && vite build`) passes with zero TypeScript or bundling errors.
- [x] `npm run lint` passes with zero ESLint errors or warnings.

## 3. Manual / Visual Verification
- [x] Run `npm run dev` and open the app in the browser.
- [x] Verify the 3D Earth renders cleanly as before with no console errors.
- [x] Verify the glowing ISS marker and minimal `ISS` label are visible orbiting just above the Earth's surface (~1.066× Earth radius) and move smoothly in real time.

