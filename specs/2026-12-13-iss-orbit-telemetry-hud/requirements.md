# Phase 3: ISS Orbit Path, Camera Follow & Telemetry HUD — Requirements

**Date:** 2026-12-13  
**Branch:** `feat/iss-orbit-telemetry-hud`  
**Roadmap Phase:** Phase 3  

---

## 1. Goal
Make ISS tracking interactive and informative by rendering its calculated orbital trajectory arc, enabling click-to-select with smooth camera follow/focus, and displaying a minimal floating dark Telemetry HUD with explicit SGP4 calculation metadata.

---

## 2. Alignment with Mission & Tech Stack
- **Cinematic Minimalism (`specs/mission.md`):** The Telemetry HUD remains hidden until the user clicks the ISS marker, keeping the initial 3D Earth viewport uncluttered. When open, it uses a compact, dark translucent panel (`backdrop-blur`, subtle border) that never obscures the globe.
- **Scientific Honesty (`specs/mission.md`):**
  - All orbital trajectory points and telemetry values are computed from bundled CelesTrak OMM JSON (`src/data/iss-omm.json`) via SGP4 (`satellite.js`).
  - The HUD displays the calculation timestamp, data source (`Bundled CelesTrak OMM`), and an explicit `"SGP4 Calculated (not live telemetry)"` notice.
- **Module Boundaries (`specs/tech-stack.md`):**
  - `src/orbital/` remains pure TypeScript with **zero** Three.js or React imports. Orbit arc sampling lives in `src/orbital/`.
  - `src/scene/` consumes plain `Vec3[]` / `SatelliteState` values to render the orbit line, handle marker selection, and drive smooth camera follow.
  - `src/components/` renders the floating dark Telemetry HUD.

---

## 3. Functional Requirements

### 3.1 Orbital Trajectory Sampling (`src/orbital/`)
- Add an orbit sampling helper (e.g. `sampleOrbitPath`) in `src/orbital/propagate.ts` (exported via `src/orbital/index.ts`).
- Samples **1 full orbital period** centered on the reference `date` (i.e., `[-period/2, +period/2]` around `date`).
- Returns an ordered array of scene-space `Vec3` points (or `{ points: Vec3[], ... }`) in Earth-Centered Fixed (ECF) coordinates matching `EARTH_RADIUS`.
- Gracefully skips or handles any sample point where SGP4 propagation returns `null`.
- Periodically or on selection, the orbit arc reflects the current orbital window without unnecessary per-frame allocation.

### 3.2 ISS Selection & Orbit Arc Rendering (`src/scene/`)
- **Click-to-Select:**
  - Clicking the ISS marker selects the ISS (toggles/opens the Telemetry HUD and displays the orbital trajectory arc).
  - Hovering over the ISS marker shows a pointer cursor and subtle visual feedback (e.g., slight scale/brightness highlight) so users discover it is interactive.
  - Provide an ample invisible hit-target sphere around the small visual beacon so clicking is effortless even when zoomed out.
- **Orbit Trajectory Arc & Direction Indicator:**
  - Rendered as a **single uniform orbit arc** (1 full orbital period centered on current time) using Three.js / Drei `<Line>` (or `THREE.Line`) with a subtle, crisp cyan/ice-blue stroke (`#38bdf8` / `#7dd3fc`) and low-to-medium opacity so it complements rather than overpowers the globe.
  - Includes **small 3D directional cones/chevrons** spaced along the orbit arc pointing forward (past → future) so users can immediately see where the ISS is moving from and to.
  - Visible when the ISS is selected (tied to ISS selection so the initial viewport stays clean).

### 3.3 Smooth Camera Follow / Focus (`src/scene/`)
- **Follow Toggle:**
  - Available in the Telemetry HUD when the ISS is selected.
  - When enabled, smoothly interpolates the camera toward a framing position oriented over the ISS while keeping the Earth centered in `OrbitControls` (or smoothly tracking the ISS's angular position around Earth) so the ISS stays in view.
  - Allows the user to zoom in/out and orbit around while following, or **pauses/exits follow** cleanly if the user manually drags to rotate away (or clicks the Follow toggle off).
  - Smoothly dampens transitions (no jarring camera snaps) and respects `CAMERA_MIN_DISTANCE` / `CAMERA_MAX_DISTANCE`.

### 3.4 Floating Telemetry HUD (`src/components/`)
- **Visibility:** Hidden by default on initial load; appears in the bottom-right (or top-right on mobile/narrow viewports) when the ISS is clicked.
- **Controls:**
  - **Follow / Unfollow** toggle button (with clear active state).
  - **Close (`×`)** button to deselect the ISS, hide the HUD, hide the orbit arc, and stop following.
- **Displayed Fields:**
  - **Name & NORAD Catalog ID** (e.g., `ISS (ZARYA)` · `NORAD 25544`)
  - **Latitude** (formatted with `° N/S`) & **Longitude** (formatted with `° E/W`)
  - **Altitude** (`km`) & **Orbital Velocity** (`km/s`)
  - **Inclination** (`°`) & **Orbital Period** (`min`)
  - **Calculation Timestamp** (UTC time, updating live at ~1 Hz or smooth interval)
  - **Data Source** (`CelesTrak OMM (Bundled)`) + OMM Epoch
  - **Notice:** Clear `"SGP4 Calculated (not live telemetry)"` badge/footer

---

## 4. Non-Goals (Out of Scope for Phase 3)
- Live CelesTrak network fetching / Express proxy (`Phase 4`).
- Multiple satellites, search, category filters, or `localStorage` favorites (`Phase 5`).
- Country boundary overlays (`Phase 5`).
- Past vs. future split-color orbit trails (single uniform 1-orbit arc selected for Phase 3).

