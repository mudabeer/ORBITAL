# Phase 4: CelesTrak Proxy/Cache & Multi-Satellite Tracking — Implementation Plan

**Date:** 2026-12-13  
**Branch:** `feat/celestrak-multi-satellite`  

---

## Task Group 1: Express Proxy & TTL Cache (`server/`, `package.json`, `vite.config.ts`)
1. Install backend & dev dependencies (`express`, `cors` if needed, `@types/express`, `concurrently`) and add npm scripts:
   - `server`: runs `server/index.ts` (e.g., via `node --experimental-strip-types` or `tsx` — check Node version in workspace).
   - `dev`: runs Vite + Express concurrently (or `dev:client` + `dev:server`).
2. Implement `server/celestrakCache.ts`:
   - Curated group config (`stations`, `weather`, `science`, `starlink`) with per-group CelesTrak URL and optional `maxItems` cap (`starlink` capped at 75).
   - In-memory `Map<string, CacheEntry>` with 2-hour TTL (`2 * 60 * 60 * 1000` ms).
   - Single-flight in-memory promise deduplication for concurrent requests to the same group.
   - Stale-on-error fallback if an expired cache entry exists and upstream fails.
   - Dependency-injectable `fetchFn` and `nowFn` for deterministic unit testing.
3. Implement `server/index.ts`:
   - Express app with `GET /api/health` and `GET /api/satellites` (accepting `?group=...` or returning all curated groups).
   - Proper HTTP status codes (`400` invalid group, `502` upstream failure with no cache).
4. Configure Vite dev proxy in `vite.config.ts`:
   - Proxy `/api` to `http://localhost:3001`.
5. Add unit tests in `server/__tests__/celestrakCache.test.ts` (mocked `fetch`):
   - Cache miss → live fetch → `cacheStatus: 'live'` & `fetchedAt` set.
   - Cache hit within 2-hour TTL → no upstream fetch → `cacheStatus: 'cached'`.
   - Expired TTL → re-fetches upstream; if upstream fails, serves stale cache with `stale: true`.
   - `starlink` group is capped to configured max count.
   - Invalid group returns error.

---

## Task Group 2: Orbital & Data Fetching Layer (`src/orbital/`, `src/services/`)
1. Extend `src/orbital/types.ts` (if needed) to support optional `group` / category metadata on `TrackedSatellite` (or keep `ParsedSatellite` pure and wrap it cleanly in `TrackedSatellite` with `group: SatelliteGroupId`).
2. Create `src/services/satelliteService.ts`:
   - Fetches curated groups from `/api/satellites` on startup.
   - Parses valid OMM records via `parseOmmRecord`, deduplicating by `noradId` (preserving primary group).
   - Returns `{ satellites, fetchedAt, status: 'live' | 'cached' | 'stale' | 'fallback', errorMessage? }`.
   - Falls back cleanly to bundled `src/data/iss-omm.json` on network/HTTP error.
3. Add unit tests for `satelliteService` (mocked `fetch`) verifying live parsing, deduplication, and offline fallback to bundled ISS OMM.

---

## Task Group 3: Performant Multi-Satellite 3D Scene (`src/scene/`)
1. Create `src/scene/SatelliteSwarm.tsx` (or `SatelliteMarkers.tsx`):
   - Renders all tracked satellites using `THREE.InstancedMesh` (excluding or highlighting the currently selected satellite).
   - Updates instance transforms in `useFrame` using `propagateSatellite` and a reusable `THREE.Object3D` dummy (zero per-frame GC allocations).
   - Handles `onClick` via `event.instanceId` to map back to the clicked satellite and call `onSelect(satellite)`.
   - Handles `onPointerOver` / `onPointerOut` to toggle `document.body.style.cursor = 'pointer'`.
2. Update `src/scene/IssMarker.tsx` → generalize to `SelectedSatelliteMarker.tsx` (or keep `IssMarker` generalized):
   - Renders the selected satellite's distinct glowing beacon/ring at its real-time SGP4 position.
3. Update `src/scene/OrbitPath.tsx` and `src/scene/SpaceScene.tsx`:
   - Ensure `OrbitPath` and `CameraController` follow whichever `selectedSatellite` is active.
   - Integrate `SatelliteSwarm` + `SelectedSatelliteMarker` cleanly in `SpaceScene`.

---

## Task Group 4: Generalized Telemetry HUD & Data Freshness Status (`src/components/`, `src/App.tsx`)
1. Update `src/components/TelemetryHud.tsx`:
   - Display dynamic satellite name, NORAD ID, group/category badge, data source (`CelesTrak OMM` or `Bundled CelesTrak OMM (Fallback)`), and all orbital telemetry fields.
2. Create `src/components/DataStatusBadge.tsx` (or integrate cleanly into `ViewportHeader.tsx` / top-right corner):
   - Compact dark pill showing tracked satellite count, data freshness (`Live` / `Cached` / `Stale` / `Offline Fallback`), and formatted `fetchedAt` UTC timestamp.
3. Update `src/App.tsx`:
   - Load satellites via `satelliteService` on mount (with bundled ISS available immediately or as fallback so the scene renders without blocking).
   - Default `selectedSatellite` to ISS (`25544`) once loaded.
   - Wire `TelemetryHud`, `DataStatusBadge`, and `SpaceScene`.

