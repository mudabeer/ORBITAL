# ORBITAL

> Explore Earth. Track Beyond.

ORBITAL is an interactive 3D satellite tracking application designed to visualize Earth and track artificial satellites orbiting our planet using real orbital data.

The application aims to combine an immersive space exploration experience with practical satellite tracking capabilities.

## Vision

Build an interactive platform where users can explore a realistic 3D representation of Earth, observe satellites moving in their actual orbits, and access information about their positions and orbital characteristics.

The Earth should be the centrepiece of the experience, while satellite information and tracking controls should make the application genuinely useful.

## Product Direction

ORBITAL follows a hybrid visual direction:

- A cinematic, realistic 3D Earth visualization.
- A clean and minimal dark interface.
- Interactive satellite tracking and exploration.
- Floating information panels for satellite telemetry.
- Subtle technical details without excessive futuristic decoration.

The interface should balance visual experience with usability.

## Core Features (Initial Direction)

### 1. 3D Earth Visualization
- Interactive 3D Earth.
- Rotation, zoom and camera controls.
- Realistic textures and atmospheric effects.
- Country boundaries and geographic visualization.
- Satellite markers positioned relative to Earth.

### 2. Satellite Tracking
- Display real artificial satellites orbiting Earth.
- Calculate satellite positions using actual orbital data.
- Visualize orbital trajectories.
- Support satellite selection and camera following.
- Begin with the International Space Station (ISS).

### 3. Satellite Information
- Satellite name and NORAD catalog ID.
- Latitude and longitude.
- Altitude and orbital velocity.
- Orbital inclination and period.
- Relevant orbital information where available.

### 4. Satellite Explorer
- Search satellites by name or catalog ID.
- Filter satellites by category.
- Select and follow satellites.
- Toggle orbital trajectories.
- Manage favourite satellites.

## Data and Scientific Accuracy

ORBITAL should use real orbital element data rather than arbitrary animations.

Initial research directions include:

- CelesTrak (GP / OMM JSON) for satellite orbital element data.
- SGP4 propagation through satellite.js.
- Appropriate coordinate transformations for positioning satellites on the 3D Earth.

The application must distinguish calculated satellite positions from actual live telemetry.

Data freshness, calculation timestamps and source limitations should be communicated clearly.

## Initial Technology Direction

The following technologies are under consideration, not yet final architectural decisions.

| Area | Candidate |
|---|---|
| Frontend | React + Vite |
| Styling | Tailwind CSS |
| 3D rendering | Three.js |
| React 3D integration | React Three Fiber |
| 3D utilities | Drei |
| Orbital calculations | satellite.js |
| Backend | Node.js + Express |
| Satellite data | CelesTrak (OMM JSON) |
| Database | MongoDB (if required) |

Technology choices should be evaluated based on project requirements and technical suitability.

## Project Principles

- Prioritize understanding over blindly generating code.
- Prefer simple, maintainable and modular architecture.
- Keep orbital calculations independent of 3D rendering.
- Prioritize scientific correctness.
- Avoid unnecessary dependencies and overengineering.
- Document important technical decisions.
- Verify implementations against agreed specifications.

## Brand Identity & Assets

ORBITAL uses the **Orbital Ring (Concept 01)** brand identity:

- Vector logo marks (dark, light, monochrome variants) are stored in `public/brand/` and the browser favicon is at `public/favicon.svg`.
- Color tokens (`#071525` Deep Navy, `#050B14` Near-Black, `#28D7F2` Electric Cyan, `#287BFF` Satellite Blue, `#F4F7FB` Space White), typography, and clearspace rules are documented in `specs/brand-identity.md`.
- The cinematic opening intro (`src/components/OrbitalIntro.tsx`, `src/components/OrbitalIntro.css`) uses `public/brand/orbital-mark-dark.svg`, matches the `#03060d` space background, supports `SKIP INTRO` / `Escape` and `prefers-reduced-motion`, and coordinates its transition with 3D Earth readiness in `src/scene/SpaceScene.tsx`.
