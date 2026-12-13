# Phase 1: Project Scaffold & Cinematic 3D Earth — Validation Criteria

Phase 1 is complete and ready to merge when all automated checks and manual visual checks below pass.

## 1. Automated Checks
- **Type Check:** `npx tsc --noEmit` exits with code `0` and zero TypeScript errors.
- **Linting:** `npm run lint` (ESLint) exits with code `0` with zero errors.
- **Production Build:** `npm run build` (`vite build`) completes cleanly with zero errors and outputs `dist/`.

## 2. Structural & Offline Asset Checks
- `public/textures/` contains the bundled Earth textures (`earth_day`, `earth_night`, `earth_specular`, `earth_bump`) and no external CDN URLs are required to render the Earth.
- Module boundaries match `specs/tech-stack.md`:
  - 3D scene components live in `src/scene/`.
  - UI overlay components live in `src/components/`.

## 3. Manual Browser Verification
Start the dev server (`npm run dev`) and inspect in a browser:
1. **Viewport & Layout (Desktop & Mobile):** Canvas fills the entire viewport (`100vw × 100dvh`) with no scrollbars, Earth is framed cleanly without clipping on both desktop landscape and mobile portrait viewports, and the minimal dark `ORBITAL` header overlay adapts cleanly without blocking touch/mouse interaction.
2. **Earth Day/Night & Atmosphere:**
   - Day side shows realistic continents/oceans with specular ocean reflection.
   - Night side smoothly transitions across the terminator into city lights.
   - Subtle atmospheric Fresnel rim glow is visible along the Earth's limb.
3. **Starfield & Controls:**
   - Subtle starfield renders in the background.
   - `OrbitControls` rotate and zoom smoothly with damping, and zoom bounds prevent clipping inside the globe or losing Earth.
4. **Console Cleanliness:** Zero runtime errors, WebGL shader compilation errors, or 404 texture errors in the browser console.

