# Phase 2: Pure Orbital Math Module & ISS Marker — Implementation Plan

**Date:** 2026-12-13  
**Branch:** `feat/orbital-math-iss-marker`

---

## Task Group 1: Dependencies & Test Setup ✅
1. [x] Install `satellite.js` (runtime dependency) and `vitest` (dev dependency).
2. [x] Add `"test": "vitest run"` and `"test:watch": "vitest"` scripts to `package.json`.
3. [x] Verify `vitest` runs cleanly with TypeScript and Vite's configuration.

## Task Group 2: Pure Orbital Math Module (`src/orbital/`) ✅
1. [x] Create `src/orbital/types.ts` with plain TypeScript interfaces/types:
   - `Vec3` (`[number, number, number]`)
   - `OmmRecord` (matching CelesTrak GP OMM JSON fields)
   - `ParsedSatellite` (metadata + `SatRec`)
   - `SatelliteState` (lat/lon/alt, `position: Vec3`, `velocityKmS`, `orbitalPeriodMin`, `timestamp`)
2. [x] Create `src/orbital/constants.ts` for orbital constants (`EARTH_RADIUS_KM = 6371`, `RAD_TO_DEG`, etc.) with zero Three.js/React imports.
3. [x] Create `src/orbital/coordinates.ts` implementing:
   - `ecfKmToScene(ecfKm: { x: number; y: number; z: number }, earthRadiusUnits?: number): Vec3`
   - `geodeticToScene(latDeg: number, lonDeg: number, altKm: number, earthRadiusUnits?: number): Vec3`
4. [x] Create `src/orbital/propagate.ts` implementing pure functions:
   - `parseOmmRecord(omm: OmmRecord): ParsedSatellite | null`
   - `propagateSatellite(sat: ParsedSatellite, date?: Date, earthRadiusUnits?: number): SatelliteState | null`
5. [x] Create `src/orbital/index.ts` barrel export.

## Task Group 3: Unit Tests (`src/orbital/__tests__/`) ✅
1. [x] Add `src/orbital/__tests__/coordinates.test.ts`:
   - Test cardinal points `(0°, 0°, 0)` → `[1, 0, 0]`, `(0°, 90°E, 0)` → `[0, 0, -1]`, `(90°N, 0°, 0)` → `[0, 1, 0]`, `(0°, 180°, 0)` → `[-1, 0, 0]`.
   - Test altitude scaling (e.g. `420 km` altitude produces vector length `~1.0659` scene units).
2. [x] Add `src/orbital/__tests__/propagate.test.ts`:
   - Test `parseOmmRecord` with the bundled ISS OMM JSON and with malformed input.
   - Test `propagateSatellite` at the OMM epoch and at `+45 min` / `+90 min` offsets:
     - Latitude stays within `[-52°, +52°]` (ISS inclination ~51.6°).
     - Altitude stays in realistic LEO range (`380–460 km`).
     - Velocity stays in realistic LEO range (`7.4–7.9 km/s`).
     - Orbital period is `~92–93 min`.

## Task Group 4: Bundled ISS Data & 3D ISS Marker ✅
1. [x] Create `src/data/iss-omm.json` containing a valid CelesTrak OMM JSON record for `ISS (ZARYA)` (NORAD ID `25544`).
2. [x] Create `src/scene/IssMarker.tsx`:
   - Parse the bundled ISS OMM once via `useMemo`.
   - Update marker `Group` position each frame using `propagateSatellite(iss, new Date(), EARTH_RADIUS)`.
   - Render a glowing 3D beacon/sphere with subtle pulse animation and a minimal floating `ISS` label (`<Html>` from `@react-three/drei`).
3. [x] Mount `<IssMarker />` inside `src/scene/SpaceScene.tsx`.

