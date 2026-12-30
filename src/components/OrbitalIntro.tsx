import { useCallback, useEffect, useRef, useState } from 'react'
import './OrbitalIntro.css'

export interface OrbitalIntroProps {
  /** Called once the intro has finished fading out or was skipped. */
  onComplete: () => void
  /** Coordinates final fade-out with 3D Earth scene readiness. */
  isSceneReady?: boolean
  /** Path to the approved ORBITAL logo asset. */
  logoSrc?: string
  /** Set false if the supplied logo asset already includes the ORBITAL wordmark. */
  showWordmark?: boolean
}

const HOLD_COMPLETE_MS = 4100
const REDUCED_MOTION_MS = 900
const EXIT_DURATION_MS = 700
const SKIP_EXIT_DURATION_MS = 320
const REDUCED_EXIT_DURATION_MS = 200
const MAX_WAIT_MS = 9000

/**
 * Cinematic ORBITAL opening sequence rendered above the live 3D Earth dashboard.
 */
export function OrbitalIntro({
  onComplete,
  isSceneReady = true,
  logoSrc = '/brand/orbital-mark-dark.svg',
  showWordmark = true,
}: OrbitalIntroProps) {
  const [timelineDone, setTimelineDone] = useState(false)
  const [isSkipped, setIsSkipped] = useState(false)
  const [safetyTimedOut, setSafetyTimedOut] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )

  const completedRef = useRef(false)
  const callbackRef = useRef(onComplete)

  useEffect(() => {
    callbackRef.current = onComplete
  }, [onComplete])

  // Run the main timeline, reduced-motion listener, Escape shortcut, and safety fallback.
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleMotionChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches)
      if (e.matches) {
        setTimelineDone(true)
      }
    }

    const timelineDuration = mediaQuery.matches
      ? REDUCED_MOTION_MS
      : HOLD_COMPLETE_MS

    const timelineTimer = window.setTimeout(() => {
      setTimelineDone(true)
    }, timelineDuration)

    const safetyTimer = window.setTimeout(() => {
      setSafetyTimedOut(true)
    }, MAX_WAIT_MS)

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSkipped(true)
      }
    }

    mediaQuery.addEventListener('change', handleMotionChange)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.clearTimeout(timelineTimer)
      window.clearTimeout(safetyTimer)
      mediaQuery.removeEventListener('change', handleMotionChange)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const isExiting = isSkipped || safetyTimedOut || (timelineDone && isSceneReady)

  // Notify parent once the CSS exit transition finishes.
  useEffect(() => {
    if (!isExiting || completedRef.current) return

    const fadeMs = reducedMotion
      ? REDUCED_EXIT_DURATION_MS
      : isSkipped
        ? SKIP_EXIT_DURATION_MS
        : EXIT_DURATION_MS

    const exitTimer = window.setTimeout(() => {
      if (completedRef.current) return
      completedRef.current = true
      callbackRef.current?.()
    }, fadeMs)

    return () => window.clearTimeout(exitTimer)
  }, [isExiting, isSkipped, reducedMotion])

  const handleSkip = useCallback(() => {
    setIsSkipped(true)
  }, [])

  const rootClassName = [
    'orbital-intro',
    isExiting ? 'orbital-intro--exiting' : '',
    isSkipped ? 'orbital-intro--skipped' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <section
      className={rootClassName}
      aria-label="ORBITAL introduction"
    >
      <div className="intro-atmosphere" aria-hidden="true" />
      <div className="intro-stars" aria-hidden="true" />

      <div className="intro-brand">
        <div className="intro-logo-frame">
          <img
            src={logoSrc}
            alt="ORBITAL"
            className="intro-logo"
            draggable={false}
          />

          {/* Subtle light pulse travelling along the exact orbital arcs */}
          <svg
            viewBox="0 0 80 80"
            className="intro-logo-orbit-pulse"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M14 52C8.5 44.5 15.5 31 31 21C44.5 12.2 59.2 10 65.5 15.2"
              pathLength={100}
              className="intro-orbit-arc intro-orbit-arc--back"
            />
            <path
              d="M68.5 22.5C72.5 30.8 63.5 45.2 48.2 55C33 64.8 18 66.2 12.2 59.5"
              pathLength={100}
              className="intro-orbit-arc intro-orbit-arc--front"
            />
          </svg>

          {/* Subtle cyan/blue light sweep across the mark */}
          <div className="intro-logo-sweep" aria-hidden="true" />
        </div>

        {showWordmark && <h1 className="intro-wordmark">ORBITAL</h1>}
      </div>

      <button
        className="intro-skip"
        onClick={handleSkip}
        type="button"
        aria-label="Skip introduction"
      >
        SKIP INTRO <span aria-hidden="true">→</span>
      </button>

    </section>
  )
}

export default OrbitalIntro
