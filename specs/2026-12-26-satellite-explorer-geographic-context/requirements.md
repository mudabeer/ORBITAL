# Phase 5: Satellite Explorer, Geographic Context & Polish — Requirements

**Date:** 2026-12-26
**Branch:** `feat/satellite-explorer-geographic-context`
**Roadmap Phase:** Phase 5

---

## 1. Goal

Complete the v1 enthusiast and learner experience with a compact Satellite Explorer, geographic context on the globe, and interaction polish. Users can find satellites by name or NORAD ID, narrow the list by CelesTrak group, save favorites in the browser, toggle the selected satellite's orbit path, and inspect satellites through the existing telemetry and camera-follow flows.

## 2. Alignment with Mission & Tech Stack

- Preserve the cinematic, dark, uncluttered viewport described in `specs/mission.md`. Explorer controls should be compact and keep Earth visually central; adapt panel placement and scrolling to narrow screens.
- Preserve scientific honesty: selection and trajectory display use the existing CelesTrak OMM records propagated by SGP4. Country outlines are geographic reference context, not satellite data or a claim of precision beyond the source geometry.
- Keep orbital math in `src/orbital/` free of React and Three.js imports. Explorer filtering, favorite persistence, and UI state belong in React/components or a small UI service; geographic rendering belongs in `src/scene/`.
- Stay within the existing React, TypeScript, Tailwind, Three.js, and R3F stack. Do not add user accounts or server-side persistence; favorites remain client-side in `localStorage` per `specs/tech-stack.md`.

## 3. Functional Requirements

### 3.1 Satellite Explorer

- Add an Explorer panel that can be opened and closed from the existing app chrome without obscuring the telemetry HUD or making Earth unusable. On wide screens, use a compact side panel; on narrow screens, use a bounded overlay or drawer with its own scroll area and safe-area spacing.
- Show the available tracked satellites in a scrollable list. Each row identifies the satellite by name, NORAD catalog ID, and primary group/category. Indicate the currently selected satellite and whether it is a favorite.
- Search case-insensitively by satellite name and by NORAD ID. Trim surrounding whitespace; an empty query shows all entries allowed by active filters. Invalid or partial numeric input must not throw or hide unrelated results unexpectedly.
- Provide category filters for `stations`, `weather`, `science`, and `starlink`. Support selecting more than one category; with no category explicitly excluded, show all categories. Preserve each satellite's primary group and use its available `groups` metadata when deciding category matches so multi-group records remain discoverable.
- Selecting a row selects the satellite in the existing scene and telemetry HUD, updates its orbit path and selected marker, and works with camera follow. Closing the Explorer must not clear the current satellite selection.
- Provide a favorites view/filter and a favorite control per row. Persist favorite NORAD IDs in `localStorage`; restore them on load. Handle unavailable storage, malformed saved data, removed satellites, and duplicate IDs without breaking Explorer use. Favorites do not require sign-in or server changes.
- Provide an orbit visibility control for the selected satellite. The orbit path is visible by default when a satellite is selected, and the control hides/shows that selected satellite's existing SGP4-sampled orbit path without changing satellite selection or camera follow. Selecting another satellite starts with its orbit visible unless the user has explicitly toggled it for that satellite during the current app session. No requirement to persist orbit visibility across reloads.
- Provide clear empty states for no search matches and for an empty favorites view. Make controls and list selection keyboard accessible with visible focus, labels, and appropriate pressed/selected state.

### 3.2 Geographic Context

- Render subtle country boundary outlines on the 3D Earth, aligned with the existing globe texture, radius, axis convention, and camera controls. Avoid labels or fill treatments that compete with satellite markers and the telemetry path.
- Use a lightweight, versioned boundary dataset that can be bundled with the app. Record its source and license/attribution in the repository. Do not fetch boundary geometry at runtime.
- Keep geometry generation/rendering outside `src/orbital/`. Reuse or dispose GPU resources correctly and avoid per-frame React state updates for static boundaries.
- The overlay must remain legible at the existing default zoom and not noticeably impair globe interaction or rendering performance on the supported desktop and mobile viewport sizes.

### 3.3 Interaction Polish

- Add concise hover/focus tooltips to satellite markers with name and NORAD ID. Tooltips should not be permanently visible, should follow accessible interaction where practical, and should remain within the viewport.
- Polish Explorer, telemetry, status, and marker transitions so selection and filtering are clear without obscuring the scene. Preserve responsive layout and safe-area behavior already used by the app.
- Keep existing data freshness messaging and the `SGP4 Calculated (not live telemetry)` notice intact.

## 4. Non-Goals

- Accounts, authentication, server-side favorite storage, or database changes.
- Custom OMM upload, ground-station pass prediction, or arbitrary user-defined orbital paths.
- More than one simultaneous orbit path; the Explorer controls the selected satellite's existing path.
- Runtime downloads of geographic boundary geometry or a new mapping framework.
- Changes to the CelesTrak proxy/cache contract or orbital propagation model.
