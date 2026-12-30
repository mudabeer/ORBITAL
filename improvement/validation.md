# ORBITAL — MVP Improvement Validation Criteria

**Date:** 2026-12-30  
**Plan:** [plan.md](file:///home/mohammad-mudabeer/cs/projects/ORBITAL/improvement/plan.md)  
**Source:** [mvp-improvement.md](file:///home/mohammad-mudabeer/cs/projects/ORBITAL/improvement/mvp-improvement.md)

---

## 1. Automated Checks (Required Before Merge)

1. **Lint (`npm run lint`):** Exits `0` with zero errors. `eslint.config.js` applies `globals.node` to `server/**` and `globals.browser` only to client code.
2. **Type checking & build:**
   - `npm run build` (`tsc --noEmit && vite build`) exits `0` with zero errors; frontend `tsconfig.json` no longer pulls in `server/`.
   - Server type check (e.g., `npx tsc -p tsconfig.server.json --noEmit`) exits `0` with zero errors.
3. **Tests (`npm test`):** All existing (35+) and newly added unit, component, and server tests pass.
4. **Whitespace & diff hygiene (`git diff --check`):** Exits `0`.
5. **Module boundary:** `src/orbital/` remains free of React and Three.js imports.

---

## 2. Backend, Security & Deployment Acceptance Criteria

1. **`GET /api/gemini` hardening:**
   - Rejects missing, over-length, or invalid `name` values with `400` without invoking `@google/genai`.
   - Separates system instructions from untrusted user input.
   - Repeated valid requests return cached Redis results within TTL without re-calling the provider.
2. **Rate limiting:** Exceeding configured per-IP limits on `/api/gemini` (and general `/api/*` limits) returns `429` before invoking upstream handlers.
3. **Timeouts:**
   - Hanging CelesTrak fetch aborts after `10_000 ms` and releases `inFlight` so subsequent callers recover.
   - Hanging Gemini request aborts at configured timeout and returns a clean error response.
4. **Redis race & fallback:**
   - Concurrent `connectRedis()` callers await a single in-flight `connectPromise` even when `redis.isOpen` is true during reconnection.
   - When Redis is unavailable, requests use the in-memory fallback instead of hammering CelesTrak on every request, and startup warns/fails clearly if `REDIS_URL` is unset in production.
5. **`inFlight` deduplication & payload validation:**
   - Concurrent misses check `this.inFlight` before querying Redis.
   - Empty `[]` or malformed CelesTrak payloads missing `NORAD_CAT_ID`, `OBJECT_NAME`, or `EPOCH` are rejected and not cached.
6. **CORS & headers:**
   - Every `/api` response includes `Vary: Origin`.
   - Non-`OPTIONS` requests with disallowed `Origin` receive `403` without executing `/api/gemini` or Redis pings.
   - `x-powered-by` is absent and security headers are present on Express responses.
7. **Error handling & shutdown:**
   - `502` responses contain generic messages (no raw upstream `error.message`); server logs structured error details via `console.error` (no stray `console.log(error)`).
   - `SIGTERM`/`SIGINT` closes the HTTP server and calls `redis.quit()` cleanly.
8. **Input & env validation:**
   - Invalid/empty `PORT` values do not resolve to `0` or `NaN`.
   - Over-length `group` query param is rejected.
9. **Deployment configs:**
   - `render.yaml` declares `GEMINI_API_KEY` (`sync: false`) and uses `buildCommand: npm ci`.
   - `vercel.json` declares `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy`, and `/api/*` rewrite behavior is documented/checked.

---

## 3. Orbital Math & 3D Scene Acceptance Criteria

1. **Atmosphere shader (`Earth.tsx`):** Sunlit hemisphere is bright (`dot(N, L)`), night side is dark, and outer silhouette alpha smoothly fades to `0.0` (no hard edge).
2. **Normal-map tangent frame (`Earth.tsx`):** Uses `vWorldPos` derivatives with `1e-8` clamp; no `NaN` artifacts at poles or UV seams.
3. **`InstancedMesh` stability (`SatelliteSwarm.tsx`):** Selecting/deselecting satellites does not unmount or recreate the `InstancedMesh` instance.
4. **Propagation gating:** While paused (and not dirty), `useFrame` skips SGP4 propagation and `instanceMatrix.needsUpdate`; tooltip position is captured inside the main loop without double propagation. Same timestamp guard holds in `SelectedSatelliteMarker`, `CameraFollowController`, and `Earth`.
5. **Smooth motion & idle pause (`App.tsx`):** At `1000×`, satellite motion advances smoothly every frame via ref instead of jumping every ~80 ms. When paused and not live, `rAF` is not continuously spun.
6. **`OrbitPath`:** Recomputes only on satellite change or `>= 5000 ms` simulation-time delta; direction cones share geometry/material or use `InstancedMesh`.
7. **UTC `EPOCH` parsing (`propagate.ts`):** `parseOmmRecord` produces identical UTC epoch timestamps regardless of host timezone when `EPOCH` lacks a trailing `Z`.
8. **Interaction polish:**
   - `setHoveredSatellite` skips state updates when `noradId` is unchanged.
   - `SelectedSatelliteMarker` pointer events call `e.stopPropagation()` and `initialPosition` does not fight `useFrame`.
   - Multi-touch pinch-zoom does not cancel camera follow.
   - `EARTH_RADIUS_KM` is imported from `src/orbital/constants.ts` (no duplicate constant).

---

## 4. Frontend State, Accessibility & UX Acceptance Criteria

1. **Favorites safety (`App.tsx`):**
   - API fallback (`status: 'fallback'`) does not prune or overwrite saved `localStorage` favorites.
   - `writeFavoriteIds` runs inside `useEffect([favorites])`, not inside state updaters (single write per change under `<StrictMode>`).
2. **Simulation clock (`simulationClock.ts`):**
   - Selecting `10×` / `60×` / `100×` / `1000×` while in `LIVE` mode produces observable playback at that rate (or is clearly disabled/indicated).
   - Pausing from rewind (`-1`) and resuming restores rewind direction.
3. **`SatelliteExplorer` ARIA:** Uses semantic `<ul>`/`<li>` (no `<button>` nested inside `role="option"` and no bare `<p>` inside `role="listbox"`), with `aria-current` or `aria-pressed` on the select button and a sibling favorite button.
4. **Mobile zoom:** `index.html` allows pinch-to-zoom (no `maximum-scale=1.0, user-scalable=no`); `touch-action: none` applies only to the canvas container.
5. **`SimulationControls`:** All playback buttons have `type="button"`; `Escape` closes the rate menu (with `stopPropagation`); outside `pointerdown` closes it; `ArrowUp`/`ArrowDown` navigate options.
6. **Responsive layout:** On narrow viewports, `SatelliteExplorer` and `SimulationControls` do not overlap; closing `TelemetryHud` removes the extra bottom offset.
7. **Service & formatting guards:**
   - `fetchSatellites` rethrows `AbortError` instead of swallowing it as fallback, and validates `groupEntry.group`.
   - `TelemetryHud` safely handles non-finite timestamps and invalid ISO `epoch` strings.
8. **Intro & Navbar:** Clicking the brand mark resets state via SPA without a full page reload; `OrbitalIntro` has no unnecessary `aria-live="polite"` and reacts to mid-intro `prefers-reduced-motion` changes.

---

## 5. Cleanup, Tooling & Documentation Checks

- Removed: `ORBITAL-Intro-Animation/`, `server/redisCacheTest.ts`, `server/AI/`, `src/components/ViewportHeader.tsx`, unused `onThemeToggle` prop/stub (unless implemented), unused `deleteCache` export, unused `OrbitalIntro.css` rules, unused `worker` Vite config, duplicate `dotenv` init.
- `CHANGELOG.md`: includes Phase 6, `/api/gemini`, deploy configs, reconciled Starlink cap (no 75 vs 150 contradiction), and versioned Phases 2–6 entries.
- `README.md`: documents `GEMINI_API_KEY`, `server`/`dev:client`/`dev:server` scripts, and `server/` install step.
- `specs/roadmap.md` and `specs/tech-stack.md`: reflect `/api/gemini` and `@google/genai`.

---

## 6. Manual Browser Verification (Required Before Merge)

1. **Earth lighting:** Rotate around the globe at a known UTC time; confirm bright sunlit rim, dark night side, smooth outer atmosphere fade, and no pole/seam artifacts.
2. **Smooth playback:** Switch through `1×`, `10×`, `60×`, `100×`, `1000×` (including from `LIVE`), rewind → pause → resume, and verify smooth continuous motion with no ~80 ms stepping.
3. **Selection & hover:** Select/deselect multiple satellites quickly; confirm hover tooltips match cursor, orbit path updates smoothly, and camera follow survives pinch-zoom.
4. **Offline/fallback:** Block `/api/satellites` with pre-populated favorites in `localStorage`; confirm ISS fallback renders and saved favorites are preserved across reload.
5. **Accessibility:** Navigate `SatelliteExplorer` and `SimulationControls` via keyboard only (`Tab`, `ArrowUp`/`ArrowDown`, `Escape`, `Enter`/`Space`); verify focus rings and screen reader hierarchy.
6. **Mobile viewport:** Test at narrow width (`~375px`); confirm no panel overlap, pinch-to-zoom works outside canvas, and `TelemetryHud` open/closed transitions cleanly.
7. **Reduced motion:** Toggle `prefers-reduced-motion` during `OrbitalIntro` and confirm immediate transition/respect.

---

## 7. Validation Run Record

### Baseline — 2026-12-30 (Pre-Implementation)

- `npm run lint && npx tsc --noEmit`: passed (exit code 0)
- `npx vitest run`: passed (8 test files, 35 tests)
- `.env`: gitignored and untracked
- Remaining items: open in [mvp-improvement.md](file:///home/mohammad-mudabeer/cs/projects/ORBITAL/improvement/mvp-improvement.md)

### Post-Implementation — 2026-12-30 (Done)

- `npm run lint`: passed (exit code 0, zero errors/warnings)
- `npm run build` (`tsc --noEmit && vite build`): passed (exit code 0; `worker: { format: 'es' }` retained in `vite.config.ts` because `satellite.js` v7's `pthreads-release/index.js` uses top-level `await`)
- `npx tsc -p tsconfig.server.json --noEmit`: passed (exit code 0)
- `npm test` (`vitest run`): passed (8 test files, 44 tests)
- `git diff --check`: passed (exit code 0)
- Module boundary (`src/orbital/` free of React/Three.js imports): passed
- Manual browser verification: marked done by user (Chrome remote debugging was unavailable during automated check)
