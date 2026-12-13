# Phase 3: ISS Orbit Path, Camera Follow & Telemetry HUD — Validation Criteria

**Date:** 2026-12-13  
**Branch:** `feat/iss-orbit-telemetry-hud`  

---

## 1. Automated Checks (Required Before Merge)
1. **Unit Tests (`npm test` / `npx vitest run`):**
   - All existing orbital tests in `src/orbital/__tests__/` pass.
   - New `sampleOrbitPath` tests pass, verifying:
     - Correct point count for 1-period centered sampling.
     - Valid LEO altitude radius bounds in scene coordinates.
     - Graceful handling of invalid inputs / edge cases.
   - `src/orbital/` maintains zero Three.js or React imports.
2. **Type Checking (`npx tsc --noEmit`):**
   - Zero TypeScript errors across `src/orbital/`, `src/scene/`, `src/components/`, and `src/App.tsx`.
3. **Production Build (`npm run build`):**
   - Vite production bundle completes cleanly with zero errors.

---

## 2. Manual Browser Verification (Required Before Merge)
Start the dev server (`npm run dev`) and verify in the browser:
1. **Initial Clean Viewport:**
   - 3D Earth and moving ISS marker render smoothly.
   - Telemetry HUD and orbit path are hidden by default.
2. **Click-to-Select & Orbit Path:**
   - Hovering the ISS marker shows a pointer cursor and subtle highlight.
   - Clicking the ISS marker opens the floating dark Telemetry HUD and displays the single uniform 1-orbit trajectory arc passing through the ISS, with small 3D directional cones/chevrons along the arc pointing in the ISS's direction of travel (past → future).
3. **Telemetry HUD Accuracy & Honesty:**
   - Displays Name, NORAD ID (`25544`), Latitude, Longitude, Altitude (~400–430 km), Velocity (~7.66 km/s), Inclination (~51.6°), Orbital Period (~92.9 min).
   - Calculation timestamp updates live (~1 Hz).
   - Displays data source and `"SGP4 Calculated (not live telemetry)"` notice.
4. **Camera Follow & Release:**
   - Clicking `Follow` smoothly focuses the camera toward the ISS and tracks its motion.
   - Dragging the globe manually releases follow mode cleanly without fighting the user.
   - Clicking `Follow` again re-engages tracking; clicking `×` (Close) hides the HUD, hides the orbit path, and disables follow mode.

