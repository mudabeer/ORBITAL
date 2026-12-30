# ORBITAL — MVP Improvement Checklist

Code review findings synthesized across **Frontend UI & Services**, **Orbital Math & 3D Scene**, and **Backend, Security & Deployment** (2026-12-30).

## Baseline Status

- `npm run lint && npx tsc --noEmit` — passed (exit code 0)
- `npx vitest run` — 8 test files, 35 tests passed
- `.env` is properly gitignored and untracked
- No `AGENTS.md` exists in the repository root

---

## High Priority

### 3D Scene & Rendering

- [x] **Fix inverted atmosphere day/night lighting & hard outer edge** — `src/scene/Earth.tsx:103-120`
  - `ATMOSPHERE_FRAGMENT_SHADER` uses `side={THREE.BackSide}` (line 189), where Three.js vertex `normal` still points outward.
  - `dot(-N, L)` (line 115) inverts the sunlit hemisphere (brightest on the night side).
  - `pow(clamp(0.62 - dot(N, V), 0.0, 1.0), 3.4)` (line 114) stays `>= 0.62` at the outer silhouette edge instead of fading to `0`.
  - **Fix:** Use `dot(N, L)` for sunlit brightness and drive rim falloff from `dot(-N, V)` so alpha smoothly reaches `0.0` at the outer edge.

- [x] **Stop recreating `InstancedMesh` on every selection change** — `src/scene/SatelliteSwarm.tsx:118`
  - `key={visibleSatellites.length}` unmounts and recreates the entire `THREE.InstancedMesh` (GPU buffer, geometry, material) whenever a satellite is selected or deselected.
  - **Fix:** Remove `key={visibleSatellites.length}` and allocate `args={[undefined, undefined, Math.max(satellites.length, 1)]}` (keying only when capacity must grow).

- [x] **Eliminate redundant per-frame SGP4 propagation & double tooltip propagation** — `src/scene/SatelliteSwarm.tsx:75-103`
  - `useFrame` propagates every visible satellite and uploads `instanceMatrix.needsUpdate = true` at 60–120 FPS even when `simulationTime` only changes every ~80 ms (or is paused).
  - `tooltipSatellite` is propagated a second time on line 101 after already being computed inside the loop.
  - **Fix:** Gate propagation on `lastPropagatedMsRef` (plus a dirty flag when `visibleSatellites` changes) and capture the tooltip position inside the loop. Apply the same timestamp guard in `SelectedSatelliteMarker.tsx:33-46`, `CameraFollowController` (`SpaceScene.tsx:96-143`), and `Earth.tsx:157-164`.

- [x] **Fix stepped 12.5 Hz motion in 3D scene** — `src/App.tsx:88-107`
  - React state ticks every `>= 80ms`, forcing full-tree re-renders and stepped motion in the scene (at `1000×`, satellites jump ~80 s / ~600 km per tick). Also, `requestAnimationFrame` keeps spinning when paused (`direction === 0 && !live`).
  - **Fix:** Advance simulation time inside a mutable ref per `useFrame` for smooth 3D motion, keep throttled React commits only for HUD/UI readouts, and skip `rAF` when paused and not live.

### Backend, Security & Deployment

- [x] **Harden `GET /api/gemini` against prompt injection, abuse, and uncached calls** — `server/index.ts:22-41`, `server/index.ts:55-83`, `server/index.ts:126-129`
  - `req.query.name` is only checked for non-empty string, then interpolated raw into `` `Research ${name}.` `` with no length cap, allowlist, or Redis caching.
  - **Fix:** Enforce a max length and strict validation (or match against cached satellite names/NORAD IDs), separate system instructions from user input, and cache responses in Redis with a TTL.

- [x] **Add rate limiting to API routes** — `server/index.ts:116-170`
  - No rate-limiting middleware is configured; every unauthenticated `GET /api/gemini` call triggers a billable `@google/genai` request, and `GET /api/health` hits Redis on every call.
  - **Fix:** Add rate limiting (e.g., `express-rate-limit` backed by Redis), with a strict per-IP limit on `/api/gemini`.

- [x] **Add timeouts to external CelesTrak and Gemini requests** — `server/celestrakCache.ts:246-251`, `server/index.ts:23-41`
  - Hanging CelesTrak fetches stall the `inFlight` promise for all deduplicated callers indefinitely; Gemini calls have no explicit timeout.
  - **Fix:** Pass `signal: AbortSignal.timeout(10_000)` to CelesTrak fetches and configure a request timeout for Gemini calls.

- [x] **Fix `connectRedis()` race condition** — `server/redis.ts:25-33`
  - `if (!redis.isOpen)` skips awaiting `connectPromise` when the client is open/reconnecting but not yet `isReady`, allowing callers to issue commands too early.
  - **Fix:** Track and await `connectPromise` whenever it is in flight regardless of `redis.isOpen`, and guard the reconnecting state.

- [x] **Add `GEMINI_API_KEY` to `render.yaml`** — `render.yaml:8-14`
  - `NODE_VERSION`, `REDIS_URL`, and `CORS_ORIGIN` are declared, but `GEMINI_API_KEY` is omitted even though `.env.example`, `server/.env.example`, and `README.md` document it.
  - **Fix:** Add `- key: GEMINI_API_KEY` with `sync: false` under `envVars`.

### Frontend State & Accessibility

- [x] **Stop wiping saved favorites on API fallback** — `src/App.tsx:56-62`
  - When `fetchSatellites()` falls back to the ISS-only dataset (`status: 'fallback'`), `App.tsx` still prunes `favorites` against `{25544}` and persists the pruned array to `localStorage`.
  - **Fix:** Only prune favorites when `nextDataset.status === 'live' || nextDataset.status === 'cached'`.

- [x] **Make simulation rate selector work (or clarify behavior) in `LIVE` mode** — `src/orbital/simulationClock.ts:24-27`, `src/App.tsx:100`, `src/App.tsx:179`
  - `setClockRate()` updates `rate` without setting `live: false`, so selecting `10×` / `100×` / `1000×` while live leaves playback locked to `Date.now()`.
  - **Fix:** Have `setClockRate()` set `live: false` when `rate !== 1`, or disable/indicate that rate only applies in non-live playback.

- [x] **Fix invalid ARIA listbox nesting in Satellite Explorer** — `src/components/SatelliteExplorer.tsx:34`
  - `<div role="listbox">` contains `<div role="option">` rows wrapping two nested `<button>` elements, plus a `<p>` empty-state message as a direct child.
  - **Fix:** Replace with a semantic `<ul>` / `<li>` list using `aria-current={selected ? 'true' : undefined}` (or `aria-pressed={selected}`) on the select button and a sibling favorite button.

- [x] **Re-enable mobile pinch-to-zoom** — `index.html:7`, `src/index.css:12`
  - `maximum-scale=1.0, user-scalable=no` blocks browser zoom on mobile (fails WCAG 1.4.4).
  - **Fix:** Remove `maximum-scale=1.0, user-scalable=no` and move `touch-action: none` to the 3D canvas container instead of `html, body, #root`.

---

## Medium Priority

### Backend Hardening & Reliability

- [x] **Reject disallowed CORS origins before executing handlers & always send `Vary: Origin`** — `server/index.ts:94-114`
  - Non-`OPTIONS` requests with disallowed `Origin` headers omit CORS headers but still call `next()` (executing `/api/gemini` or Redis pings).
  - **Fix:** Always set `Vary: Origin` and return `403` for disallowed `Origin` headers on `/api` routes.

- [x] **Disable `x-powered-by` and add security headers** — `server/index.ts:92`
  - **Fix:** Call `app.disable('x-powered-by')` and/or add `helmet`.

- [x] **Stop reflecting raw upstream error messages & log Gemini errors** — `server/celestrakCache.ts:310-314`, `server/index.ts:76-82`, `server/index.ts:151-153`, `server/index.ts:164-166`
  - Arbitrary `error.message` strings are sent to clients on 502s, while `runGeminiResearch` swallows provider errors with no logging.
  - **Fix:** Return generic client-facing error messages on 502s and log structured details server-side.

- [x] **Add graceful shutdown handlers** — `server/index.ts:178-186`
  - **Fix:** Capture the `http.Server` returned by `app.listen(...)` and handle `SIGTERM`/`SIGINT` to close HTTP connections and call `redis.quit()`.

- [x] **Add in-memory cache fallback when Redis is unavailable** — `server/redis.ts:4-8`, `server/celestrakCache.ts:158-162`, `server/celestrakCache.ts:276-285`
  - Without Redis, every request hits CelesTrak directly, risking upstream rate-limiting.
  - **Fix:** Add a small in-memory fallback map or degraded-mode guard, and warn/fail clearly at startup if `REDIS_URL` is unset in production.

- [x] **Check `inFlight` deduplication before querying Redis** — `server/celestrakCache.ts:154-191`
  - Concurrent callers on a miss/outage all wait on Redis before coalescing.
  - **Fix:** Check `this.inFlight.get(group)` before issuing `this.cacheStore.get(cacheKey)`.

- [x] **Validate upstream CelesTrak JSON shape & non-empty array before caching** — `server/celestrakCache.ts:257-266`, `server/redisCache.ts:3-8`
  - An empty `[]` would be cached for 2 hours and wipe out displayed satellites; `getCache` uses `JSON.parse(data) as T` without shape checks.
  - **Fix:** Require `payload.length > 0` and verify key fields (`NORAD_CAT_ID`, `OBJECT_NAME`, `EPOCH`) before caching.

- [x] **Use `npm ci` in Render build command** — `render.yaml:6`
  - Change `buildCommand: npm install` to `buildCommand: npm ci` for reproducible builds using `server/package-lock.json`.

- [x] **Decouple frontend/backend dependencies, TS config, and ESLint globals** — `package.json:16-27`, `server/package.json:11-16`, `tsconfig.json:21`, `eslint.config.js:11-15`
  - `express`, `dotenv`, and `redis` are duplicated, while `@google/genai` only exists in `server/package.json`.
  - `tsconfig.json` includes `["src", "server"]`, coupling frontend builds to backend deps.
  - `eslint.config.js` applies `globals.browser` to `server/**`.
  - **Fix:** Split `tsconfig.server.json`, use `globals.node` for `server/**`, and consolidate dependencies (or use npm workspaces).

### Orbital Math & 3D Scene

- [x] **Throttle `OrbitPath` recomputation & share direction cone geometry/material** — `src/scene/OrbitPath.tsx:27-33`, `src/scene/OrbitPath.tsx:49-56`, `src/scene/OrbitPath.tsx:74-89`
  - Recomputes 121 SGP4 points every 80 ms and issues 8 separate draw calls for identical cones.
  - **Fix:** Recompute only when `|simMs - lastOrbitMs| >= 5000` (or when `satellite` changes) and share one geometry/material or use an `InstancedMesh`.

- [x] **Normalize OMM `EPOCH` strings to UTC in `parseOmmRecord`** — `src/orbital/propagate.ts:55`, `src/orbital/propagate.ts:71`
  - CelesTrak `EPOCH` values omit trailing `Z`, so `Date.parse(omm.EPOCH)` parses them as local time.
  - **Fix:** Append `Z` if missing a timezone suffix matching `/(Z|[+-]\d{2}:\d{2})$/` before validating and returning `epoch`.

- [x] **Guard normal-map tangent frame against `NaN` at poles/seams** — `src/scene/Earth.tsx:39-56`
  - `inversesqrt(max(dot(T, T), dot(B, B)))` returns `Infinity` → `NaN` if both derivatives are zero, and uses normalized `-V` instead of `vWorldPos`.
  - **Fix:** Differentiate `vWorldPos` and clamp with `inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-8))`.

- [x] **Avoid redundant `setHoveredSatellite` updates on every mouse pixel** — `src/scene/SatelliteSwarm.tsx:127-129`
  - **Fix:** Guard with `setHoveredSatellite(prev => (prev?.noradId === next?.noradId ? prev : next))`.

- [x] **Stop `SelectedSatelliteMarker` `initialPosition` from fighting `useFrame` & stop pointer propagation** — `src/scene/SelectedSatelliteMarker.tsx:25-31`, `src/scene/SelectedSatelliteMarker.tsx:58`
  - **Fix:** Compute `initialPosition` only when `satellite` changes (or position purely in `useFrame`/`useLayoutEffect`) and add `e.stopPropagation()` to pointer handlers.

### Frontend UX, Services & Config

- [x] **Move `writeFavoriteIds` side effects out of state updaters** — `src/App.tsx:58-62`, `src/App.tsx:120-126`
  - Under `<StrictMode>`, updaters run twice in development, causing duplicate `localStorage` writes.
  - **Fix:** Persist `favorites` in a `useEffect([favorites])`.

- [x] **Fix keyboard, click-outside, and button types in `SimulationControls`** — `src/components/SimulationControls.tsx:35-46`
  - Move `Escape` handler (with `event.stopPropagation()`) onto the rate dropdown container, add an outside pointer-down listener, add `type="button"` on the 4 playback buttons, and add ArrowUp/ArrowDown navigation.

- [x] **Prevent mobile panel overlap & remove hardcoded bottom offset** — `src/components/SatelliteExplorer.tsx:30`, `src/components/SimulationControls.tsx:32-35`, `src/components/TelemetryHud.tsx:53`
  - `SatelliteExplorer` (`z-30`) can overlap `SimulationControls` (`z-20`) with no mutual exclusion.
  - `bottom-[calc(21dvh+1.5rem)]` reserves space even when `TelemetryHud` is closed.
  - `TelemetryHud` (`max-h-[21dvh] overflow-y-auto`) requires scrolling in a short mobile drawer.

- [x] **Preserve `AbortError` & validate `groupEntry.group` in `fetchSatellites`** — `src/services/satelliteService.ts:103-112`, `src/services/satelliteService.ts:140-143`
  - **Fix:** Rethrow `DOMException` with `name === 'AbortError'` and validate `groupEntry.group` against allowed `SatelliteGroupId` keys.

- [x] **Guard date formatting in `TelemetryHud`** — `src/components/TelemetryHud.tsx:22-28`
  - **Fix:** Check `Number.isFinite(timestampMs)` and validate ISO format in `formatEpoch` (matching `DataStatusBadge.tsx:37-43`).

- [x] **Add security headers in `vercel.json`** — `vercel.json:1-8`
  - Add `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy`.
  - Note: Catch-all rewrite `/(.*) -> /index.html` returns HTTP 200 HTML for `/api/satellites` if `VITE_API_BASE_URL` is accidentally unset in production.

---

## Low Priority & Cleanup

- [x] Remove unused starter copy `ORBITAL-Intro-Animation/` (already ported to `src/components/OrbitalIntro.*`).
- [x] Delete empty tracked file `server/redisCacheTest.ts` and empty untracked directory `server/AI/`.
- [x] Remove unused component `src/components/ViewportHeader.tsx`.
- [x] Remove unused `onThemeToggle` prop from `src/components/Navbar.tsx:4` and stub in `src/App.tsx:159` (or implement theme toggle).
- [x] Remove unused CSS rules in `src/components/OrbitalIntro.css` (`.intro-tagline`, `.intro-bottom`, `.intro-status--waiting`, `@keyframes orbital-tagline-reveal`, `@keyframes orbital-status-pulse`, and related reduced-motion rules).
- [x] Remove unused `deleteCache` export in `server/redisCache.ts:21-24`.
- [x] Remove stray `console.log(error)` in `server/celestrakCache.ts:309` (use `console.error` consistently) and duplicate `dotenv` initialization in `server/redis.ts:1` / `server/index.ts:1-2`.
- [x] Validate `PORT` parsing in `server/index.ts:179` (`""` becomes `0`, invalid strings become `NaN`).
- [x] Add length cap on `group` query param in `server/index.ts:135-141`.
- [x] Avoid canceling camera follow on multi-touch pinch-zoom in `src/scene/SpaceScene.tsx:176-184` (and review double `controls.update()` on line 142).
- [x] Preserve rewind direction (`-1`) across pause/play in `src/orbital/simulationClock.ts:31-33` (store `lastDirection`).
- [x] Reuse `EARTH_RADIUS_KM` from `src/orbital/constants.ts` instead of duplicating in `src/scene/constants.ts:3`.
- [x] Initialize `initialSun` with `getSunDirection(simulationTime)` in `src/scene/Earth.tsx:136`.
- [x] Memoize `focusedSatellite` lookup in `src/scene/SatelliteSwarm.tsx:44`.
- [x] Avoid calling `getFallbackSatelliteDataset()` twice on mount in `src/App.tsx:33-39`.
- [x] Replace `<a href="/">` in `src/components/Navbar.tsx:14` with SPA state reset to avoid full page reloads.
- [x] Remove unnecessary `aria-live="polite"` on `<section>` in `src/components/OrbitalIntro.tsx:121`, and react to mid-intro `prefers-reduced-motion` changes (`src/components/OrbitalIntro.tsx:49-60`).
- [ ] Remove unused `worker: { format: 'es' }` config in `vite.config.ts:16-18` (retained: required by `satellite.js` v7 `pthreads-release/index.js` top-level `await`).

---

## Documentation Drift

- [x] **`CHANGELOG.md`:** Add missing Phase 6 (Simulation Time), `GET /api/gemini` / `@google/genai`, and deployment config entries (`render.yaml`, `vercel.json`, `CORS_ORIGIN`). Reconcile the conflicting `"75-satellite starlink cap"` (line 14) and `"increased to 150"` (line 15) lines under `[Unreleased]`. Add versioned release entries for Phases 2–6.
- [x] **`README.md`:** Add `GEMINI_API_KEY` to Render deployment steps and `.env.example` summary (lines 88, 92). Add `npm run server`, `npm run dev:client`, and `npm run dev:server` to the script table (line 61). Note that `npm install` in `server/` is required for `@google/genai`.
- [x] **`specs/roadmap.md`:** Document the `/api/gemini` satellite research feature.
- [x] **`specs/tech-stack.md`:** Add `@google/genai` / Gemini API to the dependencies/architecture overview in Section 2.

---

## Test Coverage Gaps

- [ ] Add unit tests for `getSunDirection` (`src/scene/constants.ts`: equinoxes, solstices, 00:00/06:00/12:00/18:00 UTC).
- [ ] Add tests for `parseOmmRecord` UTC normalization without manually appending `Z` (`src/orbital/__tests__/propagate.test.ts`), string-typed numeric fields, decayed satellites, and negative `earthRadiusUnits`.
- [ ] Add `coordinates.test.ts` cases for negative lat/lon, `ecfKmToScene`/`geodeticToScene` cross-consistency, and `NaN`/`Infinity`.
- [ ] Add `simulationClock.test.ts` cases for `createLiveClock(NaN)`, invalid `setClockRate(state, 999)`, and pause-after-rewind.
- [ ] Add `boundaryGeometry.test.ts` cases for `MultiLineString`, short (`length < 4`), and odd-length encoded lines.
- [ ] Add `satelliteService.test.ts` cases for `VITE_API_BASE_URL`, `AbortSignal` aborts, group-level `stale: true`, and invalid `fetchedAt`.
- [ ] Add component tests for `App`, `SimulationControls`, `SatelliteExplorer`, `TelemetryHud`, `DataStatusBadge`, and `OrbitalIntro`.

---

## Verified / Positive Findings

- Coordinate transforms (`ecfKmToScene` `[x, z, -y]`, `geodeticToScene`, and `getSunDirection`) are right-handed and mutually consistent.
- `OrbitPath` renders a centered 1-orbit ECF 3D arc with no antimeridian wrap discontinuity.
- `Earth` properly disposes `boundaryGeometry` on unmount, disables raycasting on the boundary layer, and filters antimeridian-crossing segments.
- All 4 texture files referenced in `Earth.tsx` exist in `public/textures/`.
- `isValidGroup` uses `Object.prototype.hasOwnProperty.call`, preventing prototype pollution and SSRF.
- No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or exposed `VITE_*` secrets found in `src/`.
- `server/celestrakCache.ts` cleanly injects `cacheStore`, `fetchFn`, and `nowFn` for deterministic unit testing.
