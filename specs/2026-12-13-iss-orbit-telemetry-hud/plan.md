# Phase 3: ISS Orbit Path, Camera Follow & Telemetry HUD — Implementation Plan

**Date:** 2026-12-13  
**Branch:** `feat/iss-orbit-telemetry-hud`  

---

## Task Group 1: Orbital Trajectory Sampling (`src/orbital/`)
1. Add `sampleOrbitPath(sat, date?, options?)` in `src/orbital/propagate.ts` (and export via `src/orbital/index.ts`):
   - Defaults to 1 full orbital period (`sat.orbitalPeriodMin`) centered on `date` (`-period/2` to `+period/2`).
   - Configurable `steps` (e.g., default `120` segments → `121` points) and `earthRadiusUnits` (default `DEFAULT_EARTH_RADIUS_UNITS`).
   - Returns `Vec3[]` in scene coordinates, filtering out any `null` propagation results.
2. Add unit tests in `src/orbital/__tests__/propagate.test.ts`:
   - Verify `sampleOrbitPath` returns expected point count (`steps + 1`) for valid ISS OMM data.
   - Verify every sampled point lies at a realistic LEO radius (`> earthRadiusUnits` and `< earthRadiusUnits * 1.2`).
   - Verify start and end points of a 1-period centered arc are spatially close (completing a near-closed orbital loop in ECF, accounting for Earth's rotation over ~93 min).
   - Verify edge cases (e.g., `steps < 2` or invalid/decayed `satrec`).

---

## Task Group 2: Selection State & Orbit Path Scene Components (`src/scene/`, `src/App.tsx`)
1. Lift minimal tracking state into `src/App.tsx` (or a small shared state hook):
   - `selectedSatellite: ParsedSatellite | null` (initially `null`).
   - `isFollowing: boolean` (initially `false`; reset to `false` when deselected).
   - `telemetry: SatelliteState | null` (updated at a clean ~1 Hz interval when selected, avoiding 60fps React re-renders of the HUD).
2. Update `src/scene/IssMarker.tsx`:
   - Accept `satellite: ParsedSatellite | null`, `isSelected: boolean`, and `onSelect: () => void`.
   - Add an invisible hit-target mesh for reliable clicking and `onPointerOver` / `onPointerOut` cursor + subtle hover/selected visual feedback.
3. Create `src/scene/OrbitPath.tsx`:
   - Consumes `sampleOrbitPath` from `src/orbital/` when `isSelected` is true.
   - Renders a smooth uniform orbit arc using Drei `<Line>` (or Three.js line geometry) with subtle cyan styling (`#38bdf8`, low/medium opacity, `transparent`).
   - Computes tangent directions directly from consecutive sampled points and renders small 3D directional cones/chevrons spaced along the arc pointing forward (past → future) to indicate direction of motion.
   - Recomputes the orbit arc periodically (e.g., every 30s or when selected) rather than every frame.

---

## Task Group 3: Smooth Camera Follow (`src/scene/SpaceScene.tsx`)
1. Wire `OrbitControls` with a ref (`OrbitControlsImpl` from `three-stdlib`) and pass `isFollowing`, `onStopFollow`, and `selectedSatellite` into `SpaceScene` / a `CameraController` helper component.
2. Implement smooth camera follow inside `useFrame`:
   - When `isFollowing` is true and a satellite is selected, compute the satellite's current scene position (or radial direction from Earth center).
   - Smoothly slerp/damp the camera's direction vector toward the satellite's radial direction while preserving the user's current zoom distance (clamped to `[CAMERA_MIN_DISTANCE, CAMERA_MAX_DISTANCE]`, with a comfortable initial focus distance if currently far out).
   - Listen to `OrbitControls` `onStart` (user pointer drag) to automatically set `isFollowing(false)` so the user can always take back manual control seamlessly.

---

## Task Group 4: Floating Telemetry HUD (`src/components/TelemetryHud.tsx`)
1. Create `src/components/TelemetryHud.tsx`:
   - Hidden when `selectedSatellite === null`.
   - Floating dark glassmorphic panel (`bg-slate-950/75 backdrop-blur-md border border-slate-800/80`) positioned cleanly in the bottom-right on desktop (`bottom-5 right-5`) and responsive on smaller screens.
   - Header: Satellite Name (`ISS (ZARYA)`), NORAD ID (`NORAD 25544`), Close (`×`) button.
   - Action bar: `Follow Camera` / `Following` toggle button.
   - Telemetry grid:
     - Latitude (`° N/S`), Longitude (`° E/W`)
     - Altitude (`km`), Velocity (`km/s`)
     - Inclination (`°`), Orbital Period (`min`)
   - Footer metadata:
     - Calculation timestamp (UTC `HH:MM:SS UTC`)
     - Data source (`Bundled CelesTrak OMM`) & OMM Epoch
     - Explicit notice: `SGP4 Calculated (not live telemetry)`
2. Wire `TelemetryHud` into `src/App.tsx` and update `src/components/ViewportHeader.tsx` only if needed (e.g., subtle interaction hint like `"Click ISS to inspect"` when nothing is selected, or keep it ultra-minimal).

