# ORBITAL Intro Animation

A starter React component and CSS for the ORBITAL cinematic logo intro.

## Files

- `src/components/OrbitalIntro.jsx`
- `src/components/OrbitalIntro.css`

## Setup

1. Copy the `src/components` files into your React project.
2. Place your approved logo asset at `public/assets/orbital-logo.svg`, or pass a different `logoSrc`.
3. Import and render the intro as an overlay above your existing dashboard.

Example:

```jsx
import { useState } from "react";
import OrbitalIntro from "./components/OrbitalIntro";
import Dashboard from "./pages/Dashboard";

export default function App() {
  const [showIntro, setShowIntro] = useState(true);

  return (
    <>
      <Dashboard />
      {showIntro && (
        <OrbitalIntro
          onComplete={() => setShowIntro(false)}
          logoSrc="/assets/orbital-logo.svg"
          showWordmark={false}
        />
      )}
    </>
  );
}
```

Set `showWordmark={false}` if the approved logo image already includes the ORBITAL wordmark.

## Important integration notes

- The component is a starter visual reference, not a complete 3D Earth camera transition.
- The dashboard is rendered behind the intro. Integrate the final fade with the readiness of your actual Earth scene.
- The current 4.8-second CSS timeline and JavaScript completion timer are intentionally aligned. If you change the duration, update both.
- This starter replays whenever the component is mounted. Add route/session logic in your application if it should only appear once per browser session.
- The logo asset is intentionally not included. Use the exact approved ORBITAL logo; do not substitute the illustrative logo from earlier code.
