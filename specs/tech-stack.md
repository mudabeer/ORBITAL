# ORBITAL — Technology Stack

## 1. Locked-In Frontend Stack
| Area | Choice | Notes |
|---|---|---|
| Language | **TypeScript** | Strict type safety across orbital math, API schemas, and UI state. |
| UI Framework | **React + Vite** | Fast dev feedback, clean component model, simple bundling. |
| Styling | **Tailwind CSS** | Minimal dark-mode utility styling for floating HUD and explorer panels. |
| 3D Engine | **Three.js** | WebGL rendering, shaders/atmosphere, instanced/line geometry. |
| React 3D Integration | **React Three Fiber (R3F)** | Declarative scene graph bound to React state. |
| 3D Helpers | **Drei** | Camera controls (`OrbitControls`), stars, HTML overlays, and helpers. |
| Orbital Mechanics | **satellite.js** | SGP4/SDP4 propagation and ECI/ECF/Geodetic coordinate transforms. |

## 2. Data & Backend Architecture
- **Satellite Data Source:** CelesTrak GP / OMM (Orbit Mean-Elements Message) JSON format.
- **Proxy & Caching Strategy:** Frontend-first architecture paired with a lightweight **Node.js + Express** service (and Vite dev proxy during local development) that fetches CelesTrak responses and stores them in **Redis**. Cache entries are considered fresh for 2 hours and retained in Redis for 24 hours to support stale-on-error responses. Configure the connection with `REDIS_URL`.
  - Prevents browser CORS issues.
  - Respects CelesTrak rate limits by serving shared cached orbital elements with explicit `fetchedAt` timestamps and in-process single-flight request deduplication.
  - Includes a small bundled fallback dataset (e.g., ISS) so the app remains functional offline or if upstream CelesTrak is unreachable.
- **Optional AI Research Provider:** Google Gemini API (`@google/genai`), exposed behind `GET /api/gemini` with strict input validation, system-instruction isolation, request timeout, rate limiting, and Redis response caching when `GEMINI_API_KEY` is configured.
- **Database:** **Deferred.** No MongoDB or external database in v1. User favorites and UI preferences will use browser `localStorage` until server-side persistence is genuinely required.

## 3. Module Boundaries
- `src/orbital/` — Pure TypeScript module wrapping `satellite.js`. Responsible for parsing OMM JSON data, SGP4 propagation, coordinate frame conversions (ECI → ECF → 3D scene coordinates), velocity/period calculations, and orbit arc sampling. Time-dependent functions receive an explicit simulation `Date`; they do not read wall-clock time internally. **Zero Three.js or React imports.**
- `src/scene/` — R3F / Three.js components (Earth globe, atmosphere, lighting, starfield, satellite markers, orbit paths, camera controller). Consumes plain numeric coordinates/vectors from `src/orbital/`.
- `src/components/` — Minimal dark UI overlays (telemetry HUD, satellite explorer, freshness/status indicator).
- Application state — Owns the central simulation clock and passes the same simulation time to propagation, orbit sampling, telemetry, and scene rendering. Clock controls remain outside `src/orbital/`.
- `server/` — Lightweight Express proxy and Redis cache for CelesTrak endpoints; `/api/health` checks Redis availability and `/api/gemini` provides optional generated satellite research when `GEMINI_API_KEY` is configured.

## 4. Testing & Verification
- **Unit Tests:** Vitest for `src/orbital/` (coordinate conversions, SGP4 propagation sanity checks, orbital period/velocity math) and server cache behavior.
- **Type Checking & Linting:** `tsc --noEmit` and ESLint.

