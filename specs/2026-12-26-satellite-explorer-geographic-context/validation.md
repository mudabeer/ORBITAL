# Phase 5: Satellite Explorer, Geographic Context & Polish — Validation Criteria

**Date:** 2026-12-26
**Branch:** `feat/satellite-explorer-geographic-context` (branch creation blocked by workspace `.git` permissions)

---

## 1. Automated Checks (Required Before Merge)

1. **Unit/component tests (`npm test`):**
   - Search finds by case-insensitive name and NORAD ID, handles whitespace and empty queries, and safely handles partial/non-numeric input.
   - Category filters support multiple selected groups and include records through their `groups` metadata.
   - Favorite IDs load, deduplicate, persist, and ignore malformed/removed values; unavailable `localStorage` does not crash the app.
   - Explorer component tests cover selecting a result, changing filters, toggling favorites, empty results, and selected-satellite orbit visibility.
   - Boundary conversion tests cover expected globe-axis mapping and coordinate bounds if conversion is extracted into a pure helper.
2. **Type checking and production build (`npm run build`):** complete with zero TypeScript or Vite build errors.
3. **Linting (`npm run lint`):** completes with zero ESLint errors.
4. **Boundary asset review:** bundled boundary geometry has documented source and license/attribution, and is not fetched at runtime.
5. **Module boundary:** `src/orbital/` remains free of React and Three.js imports.

## 2. Manual Browser Verification (Required Before Merge)

1. **Explorer search and filters:** Open Explorer; search using a satellite name and NORAD ID; combine category filters; verify result rows, selected state, and no-results messaging.
2. **Selection and orbit control:** Select an Explorer row and verify the marker, telemetry HUD, and camera follow target update. Hide and restore the selected satellite's orbit path. Select a different satellite and verify its path is visible by default.
3. **Favorites:** Favorite and unfavorite satellites, reload, and verify favorites persist in `localStorage`. Verify the favorites view and empty-favorites message.
4. **Geographic overlay:** Inspect country outlines over the rotating/zoomable globe, including the antimeridian and high latitudes. Verify alignment with the Earth texture and that outlines do not block orbit controls or satellite marker selection.
5. **Marker tooltips:** Hover and keyboard-focus a satellite marker and verify the name/NORAD tooltip appears, stays within the viewport, and clears appropriately.
6. **Responsive layout and regression:** Check desktop and narrow/mobile viewport sizes for panel overlap, contained scrolling, safe-area spacing, and usable globe controls. Verify data freshness and `SGP4 Calculated (not live telemetry)` messaging remain visible and accurate.

## 3. Validation Run Record

**Run date:** 2026-12-26

- `npm test`: passed, 27 tests across 6 files. The CelesTrak cache tests use an injected in-memory store; production continues to use Redis by default.
- `npm run build`: passed. Vite reports the existing large JavaScript chunk warning; the bundled 1:10m boundary geometry contributes to that bundle.
- `npm run lint`: passed.
- Firefox browser flow: passed name and NORAD search, multi-category filtering, selection and telemetry updates, follow persistence when changing selection, orbit hide/show, favorite filter and persistence after reload, empty favorites, Escape dismissal, and marker hover/focus tooltip show and dismissal.
- Visual and responsive checks: inspected the rendered 1:10m boundary layer over the Earth texture, rotated the globe with drag controls, and checked Explorer/telemetry bounds at desktop and narrow viewport sizes. Freshness status and `SGP4 Calculated (not live telemetry)` remained visible.
