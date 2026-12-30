<div align="center">
  <img src="public/brand/orbital-mark-dark.svg" alt="ORBITAL orbital ring mark" width="88" height="88" />
  <h1>ORBITAL</h1>
  <p><strong>Explore Earth. Track Beyond.</strong></p>
  <p>An interactive 3D satellite tracking experience powered by real orbital data.</p>
  <p><a href="https://orbitalfrontend.vercel.app/">Open the live app</a></p>
  <p>
    <img src="https://img.shields.io/badge/SPACE-EXPLORATION-071525?style=flat-square" alt="Space exploration" />
    <img src="https://img.shields.io/badge/ORBITAL-DATA-28D7F2?style=flat-square&labelColor=050B14" alt="Orbital data" />
    <img src="https://img.shields.io/badge/3D-EARTH-287BFF?style=flat-square&labelColor=050B14" alt="3D Earth" />
  </p>
</div>

<hr />

ORBITAL is a web app for exploring a 3D Earth and tracking artificial satellites using CelesTrak orbital elements and SGP4 propagation. It presents calculated positions and telemetry; it does not provide live spacecraft telemetry.

## Features

- Interactive 3D Earth with day/night, surface detail, atmosphere, stars, and country boundaries.
- Satellite positions and orbital paths calculated from CelesTrak GP / OMM data with `satellite.js`.
- Curated Stations, Weather, Science, and Starlink groups, with Starlink limited to 150 records.
- Explorer search by name or NORAD ID, category filters, favorites saved in browser `localStorage`, and orbit visibility controls.
- Select a satellite to view its latitude, longitude, altitude, velocity, inclination, period, calculation time, and OMM epoch. Camera follow is available from the telemetry panel.
- Simulation clock controls for live sync, pause, reverse/forward playback, and 1×, 10×, 60×, 100×, and 1000× rates. Satellite positions, orbit paths, telemetry, and the Earth terminator use the displayed UTC simulation time.
- Data freshness status and a bundled ISS OMM fallback when the API cannot provide usable data.
- Intro animation that respects reduced-motion preferences and can be skipped.

Earth appearance switching between NASA Blue Marble and the ORBITAL dark vector style remains deferred; the current Earth appearance is unchanged.

The simulation clock implementation and its validation record are documented in [specs/2026-12-29-simulation-time-earth-appearance/](specs/2026-12-29-simulation-time-earth-appearance/).

## Technology

| Area | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| 3D rendering | Three.js, React Three Fiber, Drei |
| Orbital calculations | `satellite.js` (SGP4) |
| API | Node.js, Express |
| Upstream data | CelesTrak GP / OMM JSON |
| Shared cache | Redis |
| Tests | Vitest |

The orbital math in `src/orbital/` is kept independent of React and Three.js. The application owns simulation time and passes it to propagation, telemetry, orbit sampling, and scene rendering. The Express API fetches and caches CelesTrak groups. Redis entries are fresh for two hours and retained for 24 hours for stale-on-error responses. Concurrent refreshes for the same group are deduplicated in-process.

## Requirements

- Node.js 24 or newer for the server's native TypeScript execution.
- A Redis instance for the shared persistent API cache.
- `GEMINI_API_KEY` to use the optional satellite research endpoint.

## Local development

1. Install the root dependencies with `npm install`.
2. Copy `.env.example` to `.env`, set `REDIS_URL` to your Redis connection URL, and set `GEMINI_API_KEY` if you want to enable satellite research. The default `CORS_ORIGIN` permits the local Vite origin. For standalone server setup from `server/`, copy `server/.env.example` to `server/.env`.
3. Start the client and API together with `npm run dev`.
4. Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

The client uses Vite's `/api` proxy to reach the API on port `3001`. The server package is standalone; from `server/`, run `npm ci` (or `npm install`) to install `@google/genai` and server dependencies before running `npm start`.

Available root scripts:

| Command | Description |
|---|---|
| `npm run dev` | Start Vite and the API in watch mode |
| `npm run dev:client` | Start only the Vite frontend dev server |
| `npm run dev:server` | Start only the API in watch mode |
| `npm run server` | Start the API without watch mode |
| `npm run build` | Type-check and create the production frontend build in `dist/` |
| `npm run preview` | Preview the production frontend build |
| `npm run lint` | Run ESLint |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |

## API

| Method and path | Description |
|---|---|
| `GET /api/health` | Check API and Redis connectivity; returns HTTP 503 when Redis is unavailable. |
| `GET /api/satellites` | Return all available curated groups. A group may be omitted if its upstream request fails; the response marks partial or stale data. |
| `GET /api/satellites?group=stations` | Return one group. Valid group values are `stations`, `weather`, `science`, and `starlink`. |
| `GET /api/gemini?name=<satellite>` | Return a generated plain-English research summary for a satellite. Requires `GEMINI_API_KEY` on the server. |

The API's `CORS_ORIGIN` setting is a comma-separated list of exact browser origins. Requests without an `Origin` header are allowed for server-to-server use.

## Deployment

The repository includes `render.yaml` for the Express API and `vercel.json` for the Vite single-page app. Render uses `server/` as its root directory; Vercel uses the repository root.

1. Create the Render web service from the Blueprint. Set `REDIS_URL`, `GEMINI_API_KEY` (optional, for `/api/gemini`), and `CORS_ORIGIN` to the exact Vercel production origin (for example, `https://your-project.vercel.app`). Add preview or custom domains as comma-separated origins if they need API access. Render supplies `PORT` and runs `npm ci`.
2. Create a Vercel project from the repository root. The configured build command is `npm run build` and the output directory is `dist`. Set `VITE_API_BASE_URL` to the public Render service origin without a trailing slash (for example, `https://orbital-api.onrender.com`). This value is embedded at build time, so redeploy after changing it. Note that the catch-all SPA rewrite `/(.*) -> /index.html` will return HTML for `/api/*` requests if `VITE_API_BASE_URL` is omitted in production.
3. Check `https://<render-service>/api/health`, then open the Vercel site. Satellite data can use the bundled ISS fallback if the API cannot provide usable data.

`VITE_API_BASE_URL`, `REDIS_URL`, `GEMINI_API_KEY`, and `CORS_ORIGIN` are listed in `.env.example`. Never commit real `.env` values.

## Project layout

```text
src/
  components/   Explorer, telemetry HUD, navigation, and intro UI
  orbital/      OMM parsing, SGP4 propagation, coordinates, and orbit sampling
  scene/        Earth, satellite markers, orbit paths, and 3D scene
  services/     Frontend satellite API client and fallback data handling
server/         Express API and CelesTrak / Redis cache
specs/          Product, technical, brand, and implementation documents
public/         Brand assets, favicon, and Earth textures
```

## Brand

ORBITAL uses the **Orbital Ring (Concept 01)** identity. Logo variants are in `public/brand/`, and the favicon is `public/favicon.svg`. Colors, typography, and clearspace rules are documented in [specs/brand-identity.md](specs/brand-identity.md).
