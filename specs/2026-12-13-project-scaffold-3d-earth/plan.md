# Phase 1: Project Scaffold & Cinematic 3D Earth — Implementation Plan

## Task Group 1: Project Scaffold & Tooling Configuration
1. Initialize `package.json` with React, React DOM, TypeScript, Vite, Tailwind CSS, Three.js, `@react-three/fiber`, `@react-three/drei`, and dev/lint dependencies (`@types/three`, `@types/react`, `@types/react-dom`, ESLint, TypeScript ESLint plugins).
2. Add `index.html`, `vite.config.ts`, `tsconfig.json` (strict mode), Tailwind CSS setup (`src/index.css`), and ESLint configuration (`eslint.config.js`).
3. Add `.gitignore` (ignoring `node_modules/`, `dist/`, `.env*`, etc.) and verify `npm run build`, `npx tsc --noEmit`, and `npm run lint` run cleanly on the starter shell.

## Task Group 2: Bundled Earth Textures
1. Source or generate/fetch lightweight, open-source/public-domain Earth textures into `public/textures/`:
   - `earth_day.jpg` (daytime albedo)
   - `earth_night.jpg` (nighttime city lights)
   - `earth_specular.jpg` (ocean specular mask)
   - `earth_bump.jpg` (terrain elevation/bump detail)
2. Document texture attribution/licensing briefly in `public/textures/README.md` (or project docs if applicable).

## Task Group 3: 3D Earth, Day/Night Shader, Atmosphere & Scene
1. Create `src/scene/constants.ts` defining shared scene constants (`EARTH_RADIUS = 1`, `EARTH_RADIUS_KM = 6371`, camera bounds) and a pure helper `getSunDirection(date: Date)` computing the Earth-fixed solar unit vector from real-time UTC date/time.
2. Create `src/scene/Earth.tsx`:
   - Load the bundled textures via Three.js `TextureLoader` / R3F `useTexture`.
   - Align the Earth sphere's rotation to match the ECF axis convention (`+Y` North, `+X` Prime Meridian, `-Z` 90°E).
   - Implement a custom day/night GLSL shader blending `earth_day`, `earth_night`, specular ocean reflections, and subtle terrain shading relative to `uSunDirection` (updated smoothly over time).
   - Add a subtle Fresnel atmospheric rim glow mesh (`Atmosphere` sub-mesh or sibling component).
3. Create `src/scene/SpaceScene.tsx`:
   - Compose `<Canvas>` with appropriate camera FOV/near/far planes and initial position.
   - Include subtle starfield (`Stars`), Earth component, and `OrbitControls` with damping and min/max zoom distance.

## Task Group 4: Minimal Dark Viewport Shell & Integration
1. Create `src/components/ViewportHeader.tsx` with the minimal `ORBITAL` title/tagline overlay styled in Tailwind CSS (`pointer-events-none`, dark minimal aesthetic).
2. Wire `SpaceScene` and `ViewportHeader` in `src/App.tsx` and `src/main.tsx` with full-bleed `h-screen w-screen overflow-hidden` layout.
3. Run all automated checks (`tsc`, `eslint`, `vite build`) and verify the interactive 3D Earth in the browser.

