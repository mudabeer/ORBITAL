# Phase 2: Pure Orbital Math Module & ISS Marker — Requirements

**Date:** 2026-12-13  
**Branch:** `feat/orbital-math-iss-marker`  
**Roadmap Reference:** Phase 2 (`specs/roadmap.md`)

---

## 1. Goal

Decouple SGP4 orbital propagation and coordinate frame math from 3D rendering in a pure TypeScript module (`src/orbital/`), and render the International Space Station (ISS) moving in real time at its calculated Earth-Centered Fixed (ECF) coordinates on the 3D globe.

---

## 2. Alignment with Mission & Tech Stack

- **Scientific Honesty (`specs/mission.md`):** Position is computed from genuine CelesTrak OMM (Orbit Mean-Elements Message) orbital elements propagated via SGP4 (`satellite.js`), never arbitrary keyframed animations.
- **Architectural Discipline (`specs/mission.md` & `specs/tech-stack.md`):**
  - `src/orbital/` must have **zero Three.js or React imports**.
  - `src/scene/` consumes plain numeric vectors (`[number, number, number]`) and state from `src/orbital/`.
  - `EARTH_RADIUS = 1` scene unit equals `6,371 km` (`EARTH_RADIUS_KM`), with scene frame `+Y = North Pole`, `+X = 0° lon (Prime Meridian)`, `-Z = +90° E lon` (matching `src/scene/constants.ts`).

---

## 3. Functional Requirements

### 3.1 Pure Orbital Math Module (`src/orbital/`)
1. **OMM Parsing & Validation:**
   - Parse CelesTrak GP/OMM JSON records (`OmmRecord`) into `satellite.js` `SatRec` objects via `json2satrec` (or equivalent OMM-to-satrec conversion in `satellite.js`).
   - Extract metadata needed for identification and orbital characterization (object name, NORAD catalog ID, epoch, inclination, mean motion, orbital period).
   - Handle invalid/corrupt OMM records gracefully (explicit error or null result rather than silent NaNs).
2. **SGP4 Propagation:**
   - Propagate a `SatRec` at any given `Date` (defaulting to current wall-clock time `new Date()` in the scene) to produce a plain `SatelliteState`:
     - Geodetic coordinates: `latitudeDeg`, `longitudeDeg`, `altitudeKm`
     - Scene 3D position: `position: [number, number, number]` in normalized Earth-radius units (`1 unit = 6371 km`)
     - Orbital speed: `velocityKmS` (magnitude of ECI/ECF velocity vector in km/s)
     - Timestamp: `timestamp: number` (UTC epoch ms)
   - Return `null` cleanly if SGP4 propagation fails (e.g., decayed orbit / `position` is `false` or `undefined`).
3. **Coordinate Frame Mapping (ECF → 3D Scene):**
   - Convert `satellite.js` ECI position at `date` to ECF (`eciToEcf`) using GMST (`gstime(date)`), or geodetic (`ecfToGeodetic` / `eciToGeodetic`), and map to the Three.js scene frame:
     - `x = ecfX / EARTH_RADIUS_KM * EARTH_RADIUS`
     - `y = ecfZ / EARTH_RADIUS_KM * EARTH_RADIUS` (North Pole along `+Y`)
     - `z = -ecfY / EARTH_RADIUS_KM * EARTH_RADIUS` (`+90° E` along `-Z`)
   - Verify that `(lat=0°, lon=0°, alt=0)` maps to `[1, 0, 0]`, `(lat=0°, lon=90°E, alt=0)` maps to `[0, 0, -1]`, and `(lat=90°N, lon=0°, alt=0)` maps to `[0, 1, 0]`.

### 3.2 Bundled ISS OMM Fallback (`src/data/iss-omm.json`)
- Include a real, valid CelesTrak OMM JSON record for `ISS (ZARYA)` (NORAD ID `25544`) in `src/data/iss-omm.json`.
- Used directly in Phase 2 and retained as the offline/fallback dataset in later phases.

### 3.3 3D ISS Marker (`src/scene/IssMarker.tsx`)
- Render the ISS in `SpaceScene.tsx` at its real-time `Date.now()` propagated 3D scene position, updating smoothly in `useFrame`.
- Visual style:
  - Glowing 3D beacon/sphere with a subtle pulse animation (clean, minimal, high-contrast against both sunlit Earth and nightside space).
  - Minimal floating `ISS` label (e.g. via Drei `<Html>`), styled in the dark minimal HUD aesthetic without cluttering the viewport.

---

## 4. Non-Goals (Deferred to Later Phases)

- Orbital trajectory arc / path rendering (Phase 3).
- Click-to-select, camera follow toggle, and floating telemetry HUD panel (Phase 3).
- Live CelesTrak Express proxy/cache and multi-satellite tracking (Phase 4).
- Satellite Explorer, search, filters, and favorites (Phase 5).

