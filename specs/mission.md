# ORBITAL — Mission & Product Constitution

> **Explore Earth. Track Beyond.**

## 1. Purpose
ORBITAL is an interactive 3D satellite tracking web application that visualizes Earth as a centerpiece and explores artificial satellite positions using genuine orbital element data. Users can view positions at current, past, and future simulation times; those positions are SGP4 calculations, not live spacecraft telemetry.

## 2. Target Audience & Evolution
1. **Initial Focus — Visual Showcase:** Deliver a cinematic, realistic 3D Earth with smooth camera controls, atmospheric effects, and real satellites orbiting in space. The Earth is the centerpiece; the UI stays clean, minimal, and dark.
2. **Primary Evolution — Space Enthusiasts & Learners:** Layer in practical satellite tracking, floating telemetry panels, orbital trajectory visualization, and clear explanations of orbital data without cluttering the viewport.

## 3. Core Product Principles
- **Cinematic Minimalism:** Dark, uncluttered interface with subtle technical details and floating telemetry panels—never excessive sci-fi decoration.
- **Scientific Honesty:**
  - Use real orbital element data (CelesTrak OMM) propagated via SGP4 (`satellite.js`), never arbitrary animations.
  - Explicitly distinguish **calculated/propagated positions** from **live telemetry**, including when simulation time is offset from current UTC.
  - Surface simulation UTC, data freshness, calculation timestamps, and source limitations clearly in the UI.
- **Architectural Discipline:**
  - Keep orbital mechanics and coordinate transformations completely decoupled from 3D rendering.
  - Prefer simple, maintainable, modular code over premature abstraction.
  - Avoid unnecessary dependencies and overengineering.
  - Verify implementations against agreed specifications.

## 4. v1 Scope Boundaries
**In Scope (v1):**
- Interactive 3D Earth with realistic textures, atmosphere, lighting, and geographic context.
- SGP4 position propagation starting with the International Space Station (ISS), expanding to curated CelesTrak satellite groups, at live or user-controlled simulation time.
- Orbital trajectory visualization, satellite selection, and camera follow mode.
- Simulation clock controls for play, pause, rewind, fast-forward, live sync, UTC display, and selectable playback rates.
- Runtime Earth appearance selection between NASA Blue Marble imagery and ORBITAL's dark vector style while preserving scene interactions.
- Floating telemetry panel (Name, NORAD Catalog ID, Lat/Lon, Altitude, Velocity, Inclination, Period, Data Timestamp).
- Satellite Explorer (search by name/NORAD ID, filter by category, toggle trajectories, client-side favorites).

**Out of Scope for v1 (Deferred):**
- User accounts, authentication, and server-side database persistence.
- Ground-station pass predictions and custom OMM upload workflows.
- Mobile-native apps.

