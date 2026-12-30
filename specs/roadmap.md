# ORBITAL — Implementation Roadmap

Work is organized into very small, verifiable vertical phases. Each phase produces a working, demonstrable increment.

---

### Phase 1: Project Scaffold & Cinematic 3D Earth ✅
**Status:** Done  
**Goal:** Establish the TypeScript/React/Vite/Tailwind/R3F foundation with Earth as a realistic centerpiece.
- Initialize Vite + React + TypeScript + Tailwind CSS + R3F + Drei + Three.js.
- Render a 3D Earth sphere with realistic day/night or surface textures, specular/bump detail, subtle atmospheric Fresnel/glow, starfield background, and smooth `OrbitControls` (rotate, zoom, damping).
- Set up the minimal dark viewport shell (full-bleed canvas, subtle title/header).
- **Done when:** `npm run build` passes and the interactive 3D Earth renders smoothly in the browser.

---

### Phase 2: Pure Orbital Math Module & ISS Marker ✅
**Status:** Done  
**Goal:** Decouple SGP4 propagation from 3D rendering and place the ISS at its real calculated position.
- Create `src/orbital/` using `satellite.js` (no Three.js/React dependencies).
- Implement OMM JSON parsing, SGP4 propagation at a given `Date`, geodetic (lat/lon/alt) extraction, and Earth-fixed 3D Cartesian coordinate mapping matching the 3D globe's radius and axis convention.
- Add unit tests (Vitest) verifying coordinate transforms and ISS propagation against known values.
- Bundle an initial ISS OMM JSON fallback and render an ISS marker moving in real time on the 3D globe.
- **Done when:** Orbital unit tests pass and the ISS marker orbits at its calculated real-world coordinates.

---

### Phase 3: ISS Orbit Path, Camera Follow & Telemetry HUD ✅
**Status:** Done  
**Goal:** Make tracking interactive and informative.
- Sample past and future orbital positions in `src/orbital/` to render the ISS orbital trajectory arc.
- Add click-to-select on the ISS marker and a smooth camera follow/focus toggle.
- Build a minimal floating dark telemetry panel displaying:
  - Name & NORAD Catalog ID
  - Latitude, Longitude, Altitude, Orbital Velocity
  - Inclination & Orbital Period
  - Calculation timestamp, data source, and clear "SGP4 Calculated (not live telemetry)" notice.
- **Done when:** Selecting the ISS displays live-updating calculated telemetry, its orbital path, and allows camera following.

---

### Phase 4: CelesTrak Proxy/Cache & Multi-Satellite Tracking ✅
**Status:** Done  
**Goal:** Transition from bundled ISS data to live cached CelesTrak groups and multiple satellites.
- Add a lightweight Node.js + Express proxy/cache (`server/`) for CelesTrak GP OMM JSON endpoints with TTL caching and `fetchedAt` metadata (plus Vite dev proxy config).
- Load curated satellite groups (e.g., Stations, Starlink sample / Weather / Science) and render multiple satellite markers performantly (e.g., `InstancedMesh` or lightweight points).
- Display data freshness / last-fetched timestamp and graceful fallback status if offline.
- **Done when:** Multiple real satellites from CelesTrak render and update smoothly with visible data freshness metadata.

---

### Phase 5: Satellite Explorer, Geographic Context & Polish ✅
**Status:** Done
**Goal:** Complete the v1 enthusiast & learner experience.
- Build the Satellite Explorer panel: search by name or NORAD ID, filter by category, toggle orbital trajectories per selection, and save favorites in `localStorage`.
- Add subtle country boundaries / geographic overlay on the 3D Earth.
- Visual and performance polish (hover tooltips, smooth transitions, responsive HUD layout).
- **Done when:** Users can search, filter, favorite, inspect telemetry, and follow any tracked satellite cleanly.

---

### Phase 6: Simulation Time ✅
**Status:** Done for simulation time; Earth appearance switching deferred.
**Goal:** Let users explore satellite positions at past and future times without disturbing existing tracking interactions.
- Add a central `SimulationClock` with play, pause, rewind, fast-forward, live sync, UTC display, and selectable 1×, 10×, 60×, 100×, and 1000× rates.
- Propagate satellite positions and sample orbit paths at simulation time using the existing SGP4 implementation.
- Keep the current Earth appearance. NASA Blue Marble appearance selection remains deferred.
- **Optional AI satellite research:** `GET /api/gemini?name=<satellite>` provides cached plain-English spacecraft summaries via `@google/genai` when `GEMINI_API_KEY` is configured.
- **Done when:** Satellite positions, telemetry, Earth lighting, and paths agree with the displayed UTC simulation time while selection and camera-follow interactions remain available.

