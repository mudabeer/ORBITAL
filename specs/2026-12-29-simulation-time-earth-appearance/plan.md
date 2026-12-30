# Phase 6: Simulation Time & Earth Appearance — Implementation Plan

**Status:** Done for simulation time. Earth appearance task group deferred.
**Date:** 2026-12-29  
**Branch:** `feat/simulation-time-earth-appearance`

---

## Task Group 1: Simulation Clock State and Pure Time Helpers (`src/`)

1. Define typed simulation clock state and pure helpers for advancement, rate selection, pause/play, rewind/fast-forward, and live sync. Keep time arithmetic independent of React and Three.js.
2. Specify and implement elapsed-time handling for frame/tick updates, including tab suspension or unusually large elapsed intervals and invalid input.
3. Add focused unit tests covering initial live state, all rates, direction, pause/resume, live sync, UTC time advancement, and invalid/large elapsed values.

## Task Group 2: Shared Clock Integration (`src/App.tsx`, `src/orbital/`, `src/scene/`)

1. Own one simulation time in the app and pass it consistently to satellite propagation, telemetry, and orbit-path sampling; remove any relevant competing wall-clock reads from those flows.
2. Ensure orbit path samples are centered on the simulation time while retaining current path settings and selected-satellite behavior.
3. Preserve selected satellite and camera-follow state as simulation time changes; handle per-satellite propagation failures without breaking the clock or scene.
4. Add or update unit/component tests for propagation and orbit sampling at a supplied time, paused stability, time-dependent updates, and preserved selection/follow state.

## Task Group 3: Accessible Simulation Controls (`src/components/`, `src/App.tsx`)

1. Add the UTC display, play/pause, rewind/fast-forward, live-sync, and 1×/10×/60×/100×/1000× rate controls.
2. Wire all controls to the central clock state and clearly distinguish live, playing, paused, and offset states. Rate changes while paused must not resume playback.
3. Add keyboard, focus, labeling, responsive layout, and component tests for control behavior and state presentation.

## Task Group 4: Earth Appearance Assets and Runtime Switching (`src/scene/`, assets) — Deferred

1. Identify the existing dark vector Earth source and package/prepare a compatible NASA Blue Marble asset. Record source and redistribution/license/attribution details alongside the asset or in repository documentation.
2. Add a typed appearance selection that switches Earth surface material/texture on shared Earth geometry. Preserve boundaries, atmosphere, lighting, coordinate alignment, camera state, selection, and follow mode.
3. Handle texture loading/failure and GPU resource lifetime so the dark vector style remains usable and switching does not leak or repeatedly reload resources.
4. Add tests for appearance selection state and any extracted pure asset/selector logic; manually inspect texture alignment, loading, and fallback in the browser.

## Task Group 5: Integration, Regression, and Review

1. Integrate clock and appearance controls into the existing HUD without obscuring the Explorer or telemetry and verify narrow viewport behavior.
2. Verify the full flow: live sync, pause, each rate, reverse/forward playback, simulation-time telemetry and orbit changes, appearance switching, and preserved selection/follow.
3. Run the automated checks and browser verification listed in `validation.md`; record results before merge.
