# Phase 4: CelesTrak Proxy/Cache & Multi-Satellite Tracking — Validation Criteria

**Date:** 2026-12-13  
**Branch:** `feat/celestrak-multi-satellite`  

---

## 1. Automated Checks (Required Before Merge)
1. **Unit Tests (`npm test` / `npx vitest run`):**
   - All existing `src/orbital/__tests__/` tests pass.
   - `server/__tests__/celestrakCache.test.ts` passes with mocked `fetch`:
     - Live fetch sets `fetchedAt` and `cacheStatus: 'live'`.
     - Subsequent fetch within 2-hour TTL returns `cacheStatus: 'cached'` without calling upstream `fetch`.
     - Expired TTL triggers upstream refresh; upstream failure serves stale cache with `stale: true`.
     - `starlink` group is capped to the configured sample limit.
     - Unknown group is rejected.
   - `satelliteService` tests pass (live response parsing, deduplication, and offline fallback to bundled ISS OMM).
   - `src/orbital/` maintains zero Three.js or React imports.
2. **Type Checking (`npx tsc --noEmit`):**
   - Zero TypeScript errors across `server/`, `src/orbital/`, `src/services/`, `src/scene/`, `src/components/`, and `src/App.tsx`.
3. **Linting (`npm run lint`):**
   - Zero ESLint errors.
4. **Production Build (`npm run build`):**
   - Vite production bundle completes cleanly with zero errors.

---

## 2. Manual Browser Verification (Required Before Merge)
Start both the Express proxy and Vite dev server (`npm run dev`) and verify in the browser:
1. **Live Multi-Satellite Loading & Freshness:**
   - Multiple satellites across curated groups (`stations`, `weather`, `science`, capped `starlink`) render smoothly around the 3D Earth.
   - The Data Freshness badge displays the tracked satellite count, `Live` (or `Cached` on reload) status, and UTC `fetchedAt` timestamp.
   - Reloading the page within 2 hours serves from the Express in-memory cache (`Cached` status).
2. **Default Selection & Click-to-Select Any Satellite:**
   - ISS (`25544`) is selected by default with its Telemetry HUD and 1-orbit `OrbitPath` visible.
   - Hovering over other satellite markers shows a pointer cursor.
   - Clicking any other satellite updates the Telemetry HUD (Name, NORAD ID, group, lat/lon/alt/velocity/inclination/period) and moves the `OrbitPath` to that satellite.
   - Camera `Follow` tracks the newly selected satellite smoothly and releases on manual globe drag.
3. **Offline / Upstream Failure Fallback:**
   - Stopping the Express server (or simulating `/api/satellites` failure) triggers a graceful fallback to the bundled ISS OMM dataset, with the Data Freshness badge clearly indicating `Offline Fallback` and the ISS continuing to orbit normally.

