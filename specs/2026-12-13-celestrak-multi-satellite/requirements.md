# Phase 4: CelesTrak Proxy/Cache & Multi-Satellite Tracking — Requirements

**Date:** 2026-12-13  
**Branch:** `feat/celestrak-multi-satellite`  
**Roadmap Phase:** Phase 4  

---

## 1. Goal
Transition ORBITAL from a single bundled ISS dataset to live, cached CelesTrak OMM satellite groups—rendering multiple real satellites performantly in 3D, supporting click-to-select telemetry and orbit paths for any tracked satellite (with the ISS selected by default), and surfacing explicit data freshness and offline fallback status.

---

## 2. Alignment with Mission & Tech Stack
- **Cinematic Minimalism (`specs/mission.md`):** Keep the 3D Earth as the centerpiece. Multiple satellite markers use subtle, clean visual differentiation (e.g., distinct size/accent for the selected satellite vs. compact points/markers for others) without cluttering the viewport with permanent text labels.
- **Scientific Honesty (`specs/mission.md`):**
  - All satellites are propagated client-side from genuine CelesTrak OMM JSON via SGP4 (`satellite.js`), never arbitrary animations.
  - Surface per-group `fetchedAt` timestamps, cache status (`live`, `cached`, or `fallback`), and the `"SGP4 Calculated (not live telemetry)"` notice clearly in the UI.
  - If CelesTrak is unreachable or the proxy is offline, gracefully fall back to the bundled ISS OMM dataset (`src/data/iss-omm.json`) with a clear non-intrusive status indicator.
- **Module Boundaries (`specs/tech-stack.md`):**
  - `server/` — Lightweight Node.js + Express proxy/cache for CelesTrak GP OMM JSON endpoints (no database in v1).
  - `src/orbital/` — Pure TypeScript OMM parsing, SGP4 propagation, and batch/multi-satellite helpers with **zero** Three.js or React imports.
  - `src/scene/` — Performant multi-satellite 3D rendering (`InstancedMesh` + selected satellite highlight/orbit path + camera follow).
  - `src/components/` — Data freshness/status indicator and generalized `TelemetryHud` supporting any selected satellite.

---

## 3. Functional Requirements

### 3.1 CelesTrak Express Proxy & In-Memory Cache (`server/`)
- **Endpoint:** Expose `GET /api/satellites?group=<groupId>` (and/or `GET /api/satellites` for all curated groups) on an Express server (default port `3001`), with Vite dev server proxying `/api` requests to `http://localhost:3001`.
- **Curated Satellite Groups:**
  - `stations` — Space Stations (`GROUP=stations`, includes ISS, CSS, etc.)
  - `weather` — Weather satellites (`GROUP=weather`, e.g., NOAA, GOES, MetOp)
  - `science` — Science / Earth Observation (`GROUP=science`)
  - `starlink` — Starlink (`GROUP=starlink`), **capped/sampled** server-side (e.g., max 75 satellites) so propagation and rendering remain smooth and responsive.
- **In-Memory TTL Caching:**
  - Cache upstream CelesTrak GP OMM JSON responses (`https://celestrak.org/NORAD/elements/gp.php?GROUP=<group>&FORMAT=json`) in memory with a **2-hour TTL** (respecting CelesTrak's 2-hour GP update cadence).
  - Response payload includes:
    - `group`: group identifier
    - `satellites`: array of OMM JSON records (capped for `starlink`)
    - `fetchedAt`: ISO 8601 UTC timestamp of when the upstream fetch succeeded
    - `cacheStatus`: `'live'` (fresh upstream fetch) or `'cached'` (served from in-memory cache)
    - `stale`: boolean (true if upstream refresh failed and stale cached data was served)
- **Resilience & Error Handling:**
  - Validate `group` against the curated allowlist; return `400` for unknown groups.
  - Deduplicate concurrent in-flight upstream requests for the same group (single-flight) to avoid hammering CelesTrak.
  - If an upstream fetch fails and a stale cache entry exists, return the stale cache entry with `stale: true` rather than failing hard.
  - If no cache entry exists and upstream fails, return `502` with a structured JSON error so the client can fall back to bundled ISS data.
  - Include a `GET /api/health` endpoint returning `{ ok: true }`.

### 3.2 Client Data Fetching & Offline Fallback (`src/data/` or `src/services/`)
- Fetch the curated groups (`stations`, `weather`, `science`, `starlink`) from `/api/satellites` on app startup.
- Parse OMM records using `parseOmmRecord` from `src/orbital/`, deduplicating by `NORAD_CAT_ID` (keeping track of group membership/category metadata for each satellite).
- **Graceful Fallback:** If `/api/satellites` fails or returns no satellites, automatically load the bundled `src/data/iss-omm.json` and mark the data source status as `fallback` (`Bundled CelesTrak OMM (Offline Fallback)`).
- **Default Selection:** Select the ISS (`NORAD_CAT_ID = 25544`, or the first available satellite if ISS is absent) by default on initial load so the Telemetry HUD and orbit path are immediately informative, while still allowing the user to close (`×`) or click any other satellite.

### 3.3 Performant Multi-Satellite 3D Rendering & Selection (`src/scene/`)
- Render all tracked satellites (stations, weather, science, and sampled Starlink ~150–300 total) smoothly at 60 fps using `THREE.InstancedMesh` (updating instance matrices in `useFrame` from `propagateSatellite` without per-frame React state updates or object allocations).
- Differentiate the **currently selected satellite** visually (e.g., distinct glowing beacon/ring or highlighted color/scale) and render its 1-orbit `OrbitPath` with directional cones.
- **Click-to-Select Any Satellite:**
  - Clicking any instanced satellite marker selects that satellite, updates the `TelemetryHud` to show its live-calculated orbital parameters, and renders its `OrbitPath`.
  - Hovering over any satellite marker shows a pointer cursor (and subtle hover highlight if practical without clutter).
  - Camera follow (`isFollowing`) works seamlessly for whichever satellite is currently selected.

### 3.4 Telemetry HUD & Data Freshness Indicator (`src/components/`)
- **Generalized `TelemetryHud`:**
  - Displays the selected satellite's Name, NORAD Catalog ID, Category/Group label, Latitude, Longitude, Altitude, Orbital Velocity, Inclination, Orbital Period, Calculation Timestamp (UTC), Data Source (`CelesTrak OMM` vs `Bundled Fallback`), OMM Epoch, and `"SGP4 Calculated (not live telemetry)"` notice.
  - Retains `Follow` toggle and `Close (×)` button.
- **Data Freshness / Status Indicator:**
  - A compact, unobtrusive dark pill/badge (e.g., in the top-right or alongside `ViewportHeader`) showing:
    - Active tracked satellite count (e.g., `248 satellites`)
    - Last-fetched timestamp (`fetchedAt` in UTC or relative age) and status dot (`Live` / `Cached` / `Offline Fallback`).
    - If serving stale or offline fallback data, displays a clear, subtle warning state so the user knows live CelesTrak data is unavailable.

---

## 4. Non-Goals (Out of Scope for Phase 4)
- Satellite Explorer panel with search by name/NORAD ID, category filter toggles, and `localStorage` favorites (`Phase 5`).
- Country boundaries / geographic overlay on the 3D Earth (`Phase 5`).
- Hover text tooltips showing satellite names (`Phase 5`).
- Multiple simultaneous orbit paths (`Phase 5`).
- User accounts, database persistence, or custom OMM uploads (`Deferred post-v1`).

