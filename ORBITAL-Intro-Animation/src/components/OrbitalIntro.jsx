import { useEffect, useRef } from "react";
import "./OrbitalIntro.css";

/**
 * Cinematic ORBITAL brand intro.
 *
 * Props:
 * - onComplete: called when the intro finishes or is skipped.
 * - logoSrc: path to the approved ORBITAL logo asset.
 * - showWordmark: set false if the supplied logo already includes "ORBITAL".
 */
export default function OrbitalIntro({
  onComplete,
  logoSrc = "/assets/orbital-logo.svg",
  showWordmark = true,
}) {
  const completed = useRef(false);
  const callbackRef = useRef(onComplete);

  useEffect(() => {
    callbackRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const duration = reducedMotion ? 900 : 4800;

    const finish = () => {
      if (completed.current) return;
      completed.current = true;
      callbackRef.current?.();
    };

    const timer = window.setTimeout(finish, duration);
    return () => window.clearTimeout(timer);
  }, []);

  const handleSkip = () => {
    if (completed.current) return;
    completed.current = true;
    callbackRef.current?.();
  };

  return (
    <section className="orbital-intro" aria-label="ORBITAL introduction">
      <div className="intro-atmosphere" aria-hidden="true" />
      <div className="intro-stars" aria-hidden="true" />

      <div className="intro-brand">
        <img
          src={logoSrc}
          alt="ORBITAL"
          className="intro-logo"
          draggable="false"
        />

        {showWordmark && <h1 className="intro-wordmark">ORBITAL</h1>}

        <p className="intro-tagline">EXPLORE EARTH. TRACK BEYOND.</p>
      </div>

      <button
        className="intro-skip"
        onClick={handleSkip}
        type="button"
        aria-label="Skip introduction"
      >
        SKIP INTRO <span aria-hidden="true">→</span>
      </button>

      <div className="intro-bottom" aria-hidden="true">
        <span>ORBITAL EXPLORATION SYSTEM</span>
        <span>ESTABLISHING CONNECTION</span>
      </div>
    </section>
  );
}
