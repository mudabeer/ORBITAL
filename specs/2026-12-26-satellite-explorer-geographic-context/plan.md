# Phase 5: Satellite Explorer, Geographic Context & Polish — Implementation Plan

**Status:** Complete — validation recorded in `validation.md`.

**Date:** 2026-12-26
**Branch:** `feat/satellite-explorer-geographic-context`

---

## Task Group 1: Explorer State and Filtering (`src/`)

1. Define small, typed helpers for normalized name/NORAD search, multi-group category matching, and favorite-ID validation. Keep these helpers independent of rendering where practical.
2. Add a `localStorage` favorite helper or hook that reads/writes NORAD IDs, removes invalid/duplicate entries, and degrades safely when storage access throws.
3. Add focused unit tests for search normalization and matching, category semantics for multi-group satellites, and favorite parsing/storage failure behavior.

## Task Group 2: Satellite Explorer UI (`src/components/`, `src/App.tsx`)

1. Build a compact accessible Explorer panel with open/close control, query input, category filter chips, favorites filter, scrollable satellite rows, and selected/favorite states.
2. Wire row selection to the existing `handleSelectSatellite` flow. Add callbacks/state for favorites and Explorer visibility without changing the existing data service or satellite payload.
3. Add selected-satellite orbit visibility state and pass it through `App` to the scene. Keep visibility per NORAD ID for the current session, defaulting to visible for newly selected satellites.
4. Add keyboard, focus, loading/empty, and narrow-screen behavior; ensure the Explorer can coexist with the telemetry HUD and does not block scene gestures outside its panel.
5. Add component tests for search/filter results, category multi-select, selection, favorite actions, empty states, and orbit visibility control using the project's current test setup.

## Task Group 3: Selected Orbit Visibility and Marker Tooltips (`src/scene/`, `src/components/`)

1. Update `SpaceScene` / `OrbitPath` to accept the selected satellite's visibility flag while preserving current SGP4 path generation and camera-follow behavior.
2. Add concise name/NORAD hover and keyboard-focus tooltips to satellite markers. Ensure pointer cursor cleanup and tooltip dismissal on pointer leave or selection changes.
3. Verify marker selection from the scene and Explorer keeps one selected path and one telemetry target.

## Task Group 4: Geographic Boundary Overlay (`src/scene/`, bundled asset)

1. Select and document a lightweight country-boundary dataset with suitable redistribution terms; add source/license attribution and include only the geometry needed for the overlay.
2. Implement static boundary geometry aligned with the Earth sphere's radius and coordinate mapping. Integrate it into `Earth` or `SpaceScene` at a subtle offset/material to prevent z-fighting.
3. Dispose of generated geometry/materials appropriately and ensure the overlay does not intercept pointer events or degrade globe controls.
4. Add focused tests for any pure coordinate/geometry conversion helper and manually inspect seam, pole, and alignment behavior in the browser.

## Task Group 5: Responsive Polish and Integration

1. Refine panel layout, stacking, scroll containment, transitions, tooltip placement, and safe-area behavior across desktop and narrow viewport sizes.
2. Verify the full flow: search/filter, favorite persistence, select/follow, orbit visibility, geographic overlay, hover/focus tooltip, and unchanged freshness/scientific notices.
3. Run the agreed automated checks and complete the manual browser criteria in `validation.md` before merge.
