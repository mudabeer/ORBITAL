# Phase 6: Simulation Time — Requirements

**Date:** 2026-12-29  
**Branch:** `feat/simulation-time-earth-appearance`  
**Roadmap Phase:** Phase 6
**Implementation status:** Done for simulation time; Earth appearance switching deferred.

---

## 1. Goal

Let users inspect tracked satellite positions at past and future simulation times, control how quickly that time moves, and return to current time. Existing selection, telemetry, orbit, and camera-follow interactions remain usable while time changes. Earth appearance switching is deferred.

## 2. Alignment with Mission & Tech Stack

- Keep the Earth visually central and the controls compact, consistent with the cinematic minimalism in `specs/mission.md`.
- Preserve scientific honesty: all positions and paths remain SGP4-propagated from CelesTrak OMM data. The UI must show the simulation UTC time and retain a clear calculated-position notice; changing simulation time does not create live telemetry.
- Keep SGP4 propagation and orbit sampling in `src/orbital/`, with no React or Three.js imports. The central simulation clock is UI/application state; scene components consume its `Date` and numeric playback state.
- Stay within the React, TypeScript, Tailwind, Three.js, R3F, and satellite.js stack in `specs/tech-stack.md`. Simulation time does not change Earth geometry, orbital coordinates, or satellite data.

## 3. Functional Requirements

### 3.1 Central Simulation Clock

- Add one central clock state shared by satellite propagation, orbit path sampling, and the time controls. The displayed UTC time, satellite positions, and paths must all derive from this same simulation time.
- Support **play**, **pause**, **rewind**, **fast-forward**, and **live sync** controls. Rewind and fast-forward move simulation time backward or forward at the selected rate; pause stops time advancement; live sync returns to current wall-clock UTC and resumes normal 1× progression.
- Provide selectable rates of **1×, 10×, 60×, 100×, and 1000×**. Clearly indicate the active rate. Paused state must remain paused when the user changes rates.
- Show the current simulation time in UTC in a readable, unambiguous format. When paused or offset from wall-clock time, make that state clear; live sync must clearly indicate when simulation time is current.
- Initialize in live-sync mode at current UTC. Use elapsed time between frames/ticks to advance simulation time so playback does not depend on display refresh rate. Avoid large unintended jumps after tab suspension or visibility changes; resynchronize or cap advancement according to a documented, testable behavior.
- Handle invalid dates and non-finite elapsed/rate values safely; controls must not allow simulation time to become invalid.

### 3.2 Time-Based Propagation and Paths

- Propagate every currently tracked satellite at the shared simulation time using the existing SGP4 implementation and existing OMM records.
- Sample the selected satellite's orbit path relative to simulation time using the existing path duration/step behavior unless implementation reveals a concrete correctness or performance issue. The path must shift with simulation time rather than remain anchored to wall-clock time.
- Update selected telemetry values and timestamps to correspond to simulation time. Keep source freshness metadata distinct from simulation time and retain the `SGP4 Calculated (not live telemetry)` notice.
- Preserve selected satellite, favorites, Explorer state, and camera-follow state while scrubbing or playing simulation time. Propagation failures for an individual satellite must not invalidate the clock or crash rendering; follow existing missing-data behavior and make affected values safely unavailable.
- Ensure paused time produces stable satellite positions and orbit paths, while advancing time updates them smoothly at the selected multiplier.

### 3.3 Accessibility and Responsive Behavior

- Give each clock control an accessible name, keyboard interaction, visible focus, and a selected/pressed state. Use icons with accessible labels for playback actions.
- Place expanded simulation controls at the lower left on desktop. On narrow viewports, show a status button at the upper right that opens the controls below the Explorer trigger with a small gap. Keep the panel compact and avoid blocking globe drag/zoom outside the controls.

## 4. Non-Goals

- Historical telemetry or historical OMM archives. Past and future positions are propagation from the currently loaded OMM elements and should be described as such.
- Editing orbital elements, changing the propagation model, or adding a new upstream data provider.
- Timezone selection; the clock is UTC.
- Earth appearance selection, arbitrary user texture uploads, and runtime downloads from NASA.
- Account-based preferences, server persistence, or changes to the CelesTrak proxy/cache contract.
