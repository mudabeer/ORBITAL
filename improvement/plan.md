# ORBITAL — MVP Improvement Plan

**Status:** Draft  
**Date:** 2026-12-30  
**Source:** [mvp-improvement.md](file:///home/mohammad-mudabeer/cs/projects/ORBITAL/improvement/mvp-improvement.md)

## Baseline Status

- `npm run lint && npx tsc --noEmit` — passed (exit code 0)
- `npx vitest run` — 8 test files, 35 tests passed
- `.env` is properly gitignored and untracked
- No `AGENTS.md` exists in the repository root

---

## Execution Order Summary

1. **Task Group 1:** Orbital math & 3D rendering fixes (High + Medium)
2. **Task Group 2:** Backend security, reliability & deployment hardening (High + Medium)
3. **Task Group 3:** Frontend state, accessibility & UX fixes (High + Medium)
4. **Task Group 4:** Build tooling decoupling & low-priority cleanup
5. **Task Group 5:** Documentation alignment
6. **Task Group 6:** Test coverage expansion
7. **Task Group 7:** Integration, regression & final verification against [validation.md](file:///home/mohammad-mudabeer/cs/projects/ORBITAL/improvement/validation.md)

> Groups 1–3 touch mostly disjoint areas (`src/orbital/` + `src/scene/`, `server/` + deploy configs, and `src/components/` + `src/App.tsx` + `src/services/`), so they can be implemented in parallel after coordinating shared interfaces (specifically the mutable simulation-time ref passed from `App.tsx` to `SpaceScene.tsx`).

---

## Task Group 1: Orbital Math & 3D Rendering Fixes

### 1.1 High Priority

1. **Fix inverted atmosphere day/night lighting & hard outer edge** — `src/scene/Earth.tsx:103-120`
   - In `ATMOSPHERE_FRAGMENT_SHADER` (`side={THREE.BackSide}`), switch from `dot(-N, L)` to `dot(N, L)` for sunlit hemisphere brightness.
   - Drive rim falloff from `dot(-N, V)` so alpha smoothly reaches `0.0` at the outer silhouette edge instead of clamping at `>= 0.62`.
2. **Stop recreating `InstancedMesh` on selection change** — `src/scene/SatelliteSwarm.tsx:118`
   - Remove `key={visibleSatellites.length}`.
   - Allocate `args={[undefined, undefined, Math.max(satellites.length, 1)]}` and only key when allocated capacity must actually grow.
3. **Eliminate redundant per-frame SGP4 propagation & double tooltip propagation** — `src/scene/SatelliteSwarm.tsx:75-103`, `src/scene/SelectedSatelliteMarker.tsx:33-46`, `src/scene/SpaceScene.tsx:96-143`, `src/scene/Earth.tsx:157-164`
   - Gate `useFrame` propagation on `lastPropagatedMsRef` plus a dirty flag when `visibleSatellites` changes.
   - Capture the hovered/tooltip satellite position inside the single propagation loop instead of propagating `tooltipSatellite` a second time.
   - Apply the same timestamp guard in `SelectedSatelliteMarker.tsx`, `CameraFollowController` (`SpaceScene.tsx`), and `Earth.tsx`.
4. **Fix stepped 12.5 Hz motion in 3D scene** — `src/App.tsx:88-107`
   - Advance simulation time inside a mutable ref per `useFrame` for smooth 3D motion (especially noticeable at `1000×`).
   - Keep throttled React state commits (`>= 80ms`) only for HUD/UI readouts.
   - Skip `requestAnimationFrame` scheduling when paused and not live (`direction === 0 && !live`).

### 1.2 Medium & Low Priority

5. **Normalize OMM `EPOCH` strings to UTC** — `src/orbital/propagate.ts:55`, `src/orbital/propagate.ts:71`
   - In `parseOmmRecord`, append `Z` when missing a timezone suffix matching `/(Z|[+-]\d{2}:\d{2})$/` before validating and returning `epoch`.
6. **Throttle `OrbitPath` recomputation & share direction cone resources** — `src/scene/OrbitPath.tsx:27-33`, `src/scene/OrbitPath.tsx:49-56`, `src/scene/OrbitPath.tsx:74-89`
   - Recompute only when `|simMs - lastOrbitMs| >= 5000` or when `satellite` changes.
   - Share a single cone geometry/material (or switch to `InstancedMesh`) instead of 8 separate draw calls.
7. **Guard normal-map tangent frame against `NaN`** — `src/scene/Earth.tsx:39-56`
   - Differentiate `vWorldPos` instead of normalized `-V` and clamp with `inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-8))`.
   - Initialize `initialSun` with `getSunDirection(simulationTime)` (`src/scene/Earth.tsx:136`).
8. **Avoid redundant hover updates & memoize lookup** — `src/scene/SatelliteSwarm.tsx:44`, `src/scene/SatelliteSwarm.tsx:127-129`
   - Guard `setHoveredSatellite(prev => (prev?.noradId === next?.noradId ? prev : next))`.
   - Memoize `focusedSatellite` lookup.
9. **Stabilize `SelectedSatelliteMarker` positioning & pointer handling** — `src/scene/SelectedSatelliteMarker.tsx:25-31`, `src/scene/SelectedSatelliteMarker.tsx:58`
   - Compute `initialPosition` only when `satellite` changes (or position purely via `useFrame`/`useLayoutEffect`).
   - Add `e.stopPropagation()` to pointer handlers.
10. **Refine camera-follow & constant reuse** — `src/scene/SpaceScene.tsx:142`, `src/scene/SpaceScene.tsx:176-184`, `src/scene/constants.ts:3`
    - Avoid canceling camera follow on multi-touch pinch-zoom, and review the double `controls.update()` call on line 142.
    - Reuse `EARTH_RADIUS_KM` from `src/orbital/constants.ts` instead of duplicating it in `src/scene/constants.ts`.

---

## Task Group 2: Backend Security, Reliability & Deployment Hardening

### 2.1 High Priority

1. **Fix `connectRedis()` race condition** — `server/redis.ts:25-33`
   - Track and await `connectPromise` whenever a connection attempt is in flight regardless of `redis.isOpen`, and guard the reconnecting state before returning a client.
2. **Add timeouts to external CelesTrak and Gemini requests** — `server/celestrakCache.ts:246-251`, `server/index.ts:23-41`
   - Pass `signal: AbortSignal.timeout(10_000)` to CelesTrak `fetch` calls.
   - Configure an explicit timeout on `@google/genai` requests.
3. **Harden `GET /api/gemini` against prompt injection, abuse, and uncached calls** — `server/index.ts:22-41`, `server/index.ts:55-83`, `server/index.ts:126-129`
   - Enforce a max length and strict validation on `req.query.name` (or match against cached satellite names/NORAD IDs).
   - Separate system instructions from untrusted user input.
   - Cache responses in Redis with an appropriate TTL.
4. **Add rate limiting to API routes** — `server/index.ts:116-170`
   - Add rate-limiting middleware (e.g., `express-rate-limit` backed by Redis) with a strict per-IP limit on `/api/gemini` and a sensible limit on other `/api/*` routes (including `/api/health`).
5. **Add `GEMINI_API_KEY` to `render.yaml`** — `render.yaml:8-14`
   - Add `- key: GEMINI_API_KEY` with `sync: false` under `envVars`.

### 2.2 Medium & Low Priority

6. **Reject disallowed CORS origins & send `Vary: Origin`** — `server/index.ts:94-114`
   - Always set `Vary: Origin`.
   - Return `403` for disallowed `Origin` headers on `/api` routes before executing route handlers.
7. **Disable `x-powered-by` & add security headers** — `server/index.ts:92`
   - Call `app.disable('x-powered-by')` and/or configure `helmet`.
8. **Stop reflecting raw upstream error messages & log Gemini errors** — `server/celestrakCache.ts:309-314`, `server/index.ts:76-82`, `server/index.ts:151-153`, `server/index.ts:164-166`
   - Return generic client-facing error messages on `502` responses.
   - Log structured details server-side with `console.error` (removing stray `console.log(error)`).
9. **Add graceful shutdown handlers** — `server/index.ts:178-186`
   - Capture the `http.Server` instance returned by `app.listen(...)` and handle `SIGTERM`/`SIGINT` to close connections and call `redis.quit()`.
10. **Add in-memory cache fallback when Redis is unavailable** — `server/redis.ts:4-8`, `server/celestrakCache.ts:158-162`, `server/celestrakCache.ts:276-285`
    - Provide a small in-memory fallback map or degraded-mode guard so outages do not hammer CelesTrak.
    - Warn or fail clearly at startup if `REDIS_URL` is unset in production.
11. **Check `inFlight` deduplication before querying Redis** — `server/celestrakCache.ts:154-191`
    - Check `this.inFlight.get(group)` before issuing `this.cacheStore.get(cacheKey)`.
12. **Validate upstream CelesTrak JSON shape & non-empty array** — `server/celestrakCache.ts:257-266`, `server/redisCache.ts:3-8`
    - Require `payload.length > 0` and verify key fields (`NORAD_CAT_ID`, `OBJECT_NAME`, `EPOCH`) before caching.
13. **Validate `PORT` & `group` query param; deduplicate `dotenv` init** — `server/index.ts:1-2`, `server/index.ts:135-141`, `server/index.ts:179`, `server/redis.ts:1`
    - Reject empty/non-numeric/out-of-range `PORT` values (fall back or fail loudly instead of `0`/`NaN`).
    - Enforce a length cap on `req.query.group`.
    - Keep `dotenv` initialization in one entrypoint (`server/index.ts`).
14. **Use `npm ci` in Render build command** — `render.yaml:6`
    - Change `buildCommand: npm install` to `buildCommand: npm ci`.
15. **Add security headers in `vercel.json`** — `vercel.json:1-8`
    - Add `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy`.
    - Document/verify that the catch-all rewrite `/(.*) -> /index.html` returns HTML if `VITE_API_BASE_URL` is omitted in production.

---

## Task Group 3: Frontend State, Accessibility & UX Fixes

### 3.1 High Priority

1. **Stop wiping saved favorites on API fallback** — `src/App.tsx:56-62`
   - Only prune `favorites` when `nextDataset.status === 'live' || nextDataset.status === 'cached'`.
2. **Make simulation rate selector work (or clarify) in `LIVE` mode** — `src/orbital/simulationClock.ts:24-27`, `src/App.tsx:100`, `src/App.tsx:179`
   - Have `setClockRate()` set `live: false` when `rate !== 1` (or clearly disable/indicate rate applies only outside live mode).
   - Also preserve rewind direction (`-1`) across pause/play by tracking `lastDirection` (`src/orbital/simulationClock.ts:31-33`).
3. **Fix invalid ARIA listbox nesting in `SatelliteExplorer`** — `src/components/SatelliteExplorer.tsx:34`
   - Replace `<div role="listbox">` / `<div role="option">` wrapping nested buttons and `<p>` with a semantic `<ul>` / `<li>` list using `aria-current={selected ? 'true' : undefined}` (or `aria-pressed={selected}`) on the select button and a sibling favorite button.
4. **Re-enable mobile pinch-to-zoom** — `index.html:7`, `src/index.css:12`
   - Remove `maximum-scale=1.0, user-scalable=no` from the viewport meta tag.
   - Move `touch-action: none` from `html, body, #root` to the 3D canvas container.

### 3.2 Medium & Low Priority

5. **Move `writeFavoriteIds` side effects out of state updaters** — `src/App.tsx:58-62`, `src/App.tsx:120-126`
   - Persist `favorites` via `useEffect([favorites])` to avoid duplicate writes under `<StrictMode>`.
   - Avoid calling `getFallbackSatelliteDataset()` twice on mount (`src/App.tsx:33-39`).
6. **Fix keyboard, click-outside, and button types in `SimulationControls`** — `src/components/SimulationControls.tsx:35-46`
   - Move `Escape` handling (with `event.stopPropagation()`) onto the rate dropdown container.
   - Add an outside `pointerdown` listener to close the menu.
   - Add `type="button"` to the 4 playback buttons.
   - Add `ArrowUp` / `ArrowDown` menu navigation.
7. **Prevent mobile panel overlap & remove hardcoded bottom offset** — `src/components/SatelliteExplorer.tsx:30`, `src/components/SimulationControls.tsx:32-35`, `src/components/TelemetryHud.tsx:53`
   - Coordinate open state so `SatelliteExplorer` (`z-30`) and `SimulationControls` (`z-20`) cannot overlap on narrow viewports.
   - Remove `bottom-[calc(21dvh+1.5rem)]` when `TelemetryHud` is closed.
   - Ensure `TelemetryHud` mobile layout stays readable without awkward inner scrolling.
8. **Preserve `AbortError` & validate `groupEntry.group` in `fetchSatellites`** — `src/services/satelliteService.ts:103-112`, `src/services/satelliteService.ts:140-143`
   - Rethrow `DOMException` when `name === 'AbortError'`.
   - Validate `groupEntry.group` against allowed `SatelliteGroupId` keys.
9. **Guard date formatting in `TelemetryHud`** — `src/components/TelemetryHud.tsx:22-28`
   - Check `Number.isFinite(timestampMs)` and validate ISO format in `formatEpoch` (matching `DataStatusBadge.tsx:37-43`).
10. **Navbar & OrbitalIntro polish** — `src/components/Navbar.tsx:4`, `src/components/Navbar.tsx:14`, `src/components/OrbitalIntro.tsx:49-60`, `src/components/OrbitalIntro.tsx:121`
    - Replace `<a href="/">` with SPA state reset to avoid full page reloads.
    - Remove unused `onThemeToggle` prop and stub (or implement theme toggle).
    - Remove unnecessary `aria-live="polite"` on `<section>` and react to mid-intro `prefers-reduced-motion` changes in `OrbitalIntro.tsx`.

---

## Task Group 4: Build Tooling Decoupling & Low-Priority Cleanup

1. **Decouple frontend/backend tooling** — `package.json`, `server/package.json`, `tsconfig.json:21`, `eslint.config.js:11-15`
   - Split `tsconfig.server.json` so frontend `tsconfig.json` excludes `server/`.
   - Apply `globals.node` to `server/**` in `eslint.config.js`.
   - Consolidate duplicated `express`, `dotenv`, and `redis` dependencies (or adopt npm workspaces).
2. **Delete unused files, directories, exports, CSS, and config**
   - Remove unused starter copy `ORBITAL-Intro-Animation/`.
   - Delete empty tracked file `server/redisCacheTest.ts` and empty untracked directory `server/AI/`.
   - Remove unused `src/components/ViewportHeader.tsx`.
   - Remove unused `deleteCache` export in `server/redisCache.ts:21-24`.
   - Remove unused CSS rules in `src/components/OrbitalIntro.css` (`.intro-tagline`, `.intro-bottom`, `.intro-status--waiting`, `@keyframes orbital-tagline-reveal`, `@keyframes orbital-status-pulse`, and related reduced-motion rules).
   - Remove unused `worker: { format: 'es' }` in `vite.config.ts:16-18`.

---

## Task Group 5: Documentation Alignment

1. **`CHANGELOG.md`** — Add missing Phase 6 (Simulation Time), `GET /api/gemini` / `@google/genai`, and deployment entries (`render.yaml`, `vercel.json`, `CORS_ORIGIN`). Reconcile the conflicting `"75-satellite starlink cap"` (line 14) and `"increased to 150"` (line 15) lines under `[Unreleased]`. Add versioned release entries for Phases 2–6.
2. **`README.md`** — Add `GEMINI_API_KEY` to Render steps and `.env.example` summary. Add `npm run server`, `npm run dev:client`, and `npm run dev:server` to the script table. Note that `npm install` (or `npm ci`) in `server/` is required for `@google/genai`.
3. **`specs/roadmap.md`** — Document the `/api/gemini` satellite research feature.
4. **`specs/tech-stack.md`** — Add `@google/genai` / Gemini API to Section 2.

---

## Task Group 6: Test Coverage Expansion

1. **Orbital & Scene unit tests**
   - `getSunDirection` (`src/scene/constants.ts`): equinoxes, solstices, `00:00`/`06:00`/`12:00`/`18:00` UTC.
   - `parseOmmRecord` (`src/orbital/__tests__/propagate.test.ts`): UTC normalization without manual `Z`, string-typed numeric fields, decayed satellites, negative `earthRadiusUnits`.
   - `coordinates.test.ts`: negative lat/lon, `ecfKmToScene`/`geodeticToScene` cross-consistency, `NaN`/`Infinity`.
   - `simulationClock.test.ts`: `createLiveClock(NaN)`, invalid `setClockRate(state, 999)`, `setClockRate` leaving live mode, pause-after-rewind direction preservation.
   - `boundaryGeometry.test.ts`: `MultiLineString`, short (`length < 4`), odd-length encoded lines.
2. **Service & Component tests**
   - `satelliteService.test.ts`: `VITE_API_BASE_URL`, `AbortSignal` aborts, group-level `stale: true`, invalid `fetchedAt`, unknown `groupEntry.group`.
   - Component tests for `App`, `SimulationControls`, `SatelliteExplorer`, `TelemetryHud`, `DataStatusBadge`, and `OrbitalIntro`.
3. **Backend tests**
   - `/api/gemini` input validation, length cap, prompt isolation, Redis caching, rate limiting, and timeout handling.
   - CORS `403` rejection + `Vary: Origin`, security headers, generic `502` responses, `connectRedis()` race condition, `inFlight`-before-Redis coalescing, in-memory fallback, CelesTrak shape/empty-array rejection, and `PORT`/`group` validation.

---

## Task Group 7: Integration, Regression & Sign-Off

1. Run all automated checks listed in [validation.md](file:///home/mohammad-mudabeer/cs/projects/ORBITAL/improvement/validation.md).
2. Perform desktop and mobile browser verification (rendering, smooth motion, keyboard/a11y, fallback handling).
3. Record results in Section 7 of [validation.md](file:///home/mohammad-mudabeer/cs/projects/ORBITAL/improvement/validation.md) and update checkboxes in [mvp-improvement.md](file:///home/mohammad-mudabeer/cs/projects/ORBITAL/improvement/mvp-improvement.md).
