# Phase 6: Simulation Time & Earth Appearance — Validation Criteria

**Date:** 2026-12-29  
**Branch:** `feat/simulation-time-earth-appearance`

---

## 1. Automated Checks (Required Before Merge)

1. **Unit/component tests (`npm test`):**
   - Clock tests cover initialization in live sync, play/pause, rewind/fast-forward, all five rates, rate changes while paused, UTC progression, live resync, invalid inputs, and tab-suspension/large elapsed handling.
   - Propagation and orbit-path tests verify positions and sampled paths use the supplied simulation time, remain stable while paused, and change as simulation time advances.
   - Integration/component tests verify selected satellite, favorites/Explorer state, and camera-follow state persist through time changes, and an individual propagation failure does not break other satellites or the clock.
   - Earth selector tests verify both choices, active/selected state, and fallback behavior when the imagery asset fails to load.
2. **Type checking and production build (`npm run build`):** complete with zero TypeScript or Vite build errors.
3. **Linting (`npm run lint`):** completes with zero ESLint errors.
4. **Module review:** `src/orbital/` remains free of React and Three.js imports.

## 2. Manual Browser Verification (Required Before Merge)

1. **Clock controls:** Confirm initial UTC is live and advances at 1×. Pause and verify it stops; rewind and fast-forward at each offered multiplier; verify displayed UTC and active playback/rate state. Change rate while paused and confirm it remains paused. Use live sync and confirm the displayed UTC returns to current time and advances at 1×.
2. **Satellite propagation:** With multiple satellites visible, pause at a time and verify markers, telemetry, and the selected orbit path are stable and correspond to that UTC. Advance and rewind and verify positions and the selected orbit path update with simulation time. Check that source freshness metadata remains distinct from simulation time and the calculated-not-live notice remains visible.
3. **Interaction preservation:** Select a satellite, enable camera follow, then pause, rewind, fast-forward, and live sync. Confirm the selected satellite and follow state remain unchanged. Verify Explorer and favorites continue to work.
4. **Responsive and accessibility checks:** Use keyboard navigation and visible focus for clock controls. Check readable UTC and usable controls at desktop and narrow viewport sizes; confirm controls do not prevent globe interaction outside their bounds.

## 3. Validation Run Record

**2026-12-30**

- `npm test`: passed (8 files, 35 tests), including Gemini endpoint configuration, input validation, response, and provider-failure coverage.
- `npm run build`: passed. Vite reports satellite.js Node module externalization notices and a large-chunk warning.
- `npm run lint`: passed with no warnings.
- `git diff --check`: passed.
- Gemini API calls were not sent because no real provider key was supplied; configured and unconfigured behavior is covered using a stubbed provider.
- Browser verification: not run in this environment, so visual and keyboard interaction criteria remain unverified.
- Earth appearance switching was dropped from implementation scope; the existing Earth rendering remains unchanged. Automated coverage for propagation/path integration, preserved follow state, and Earth appearance selection is not present in this implementation.
