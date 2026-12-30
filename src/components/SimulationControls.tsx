import { useEffect, useRef, useState } from 'react'
import { SIMULATION_RATES, type SimulationClockState } from '../orbital/simulationClock'

function ControlIcon({ kind }: { kind: 'rewind' | 'play' | 'pause' | 'forward' | 'sync' }) {
  const paths = {
    rewind: <><path d="M11 6 4 12l7 6V6Z"/><path d="M20 6 13 12l7 6V6Z"/></>,
    play: <path d="M7 4.5v15l12-7.5-12-7.5Z"/>,
    pause: <><path d="M6 5h4v14H6z"/><path d="M14 5h4v14h-4z"/></>,
    forward: <><path d="m4 6 7 6-7 6V6Z"/><path d="m13 6 7 6-7 6V6Z"/></>,
    sync: <><path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/></>,
  }
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5">{paths[kind]}</svg>
}

interface Props {
  clock: SimulationClockState
  mobileOpen?: boolean
  onMobileOpenChange?: (open: boolean) => void
  onPlay: () => void
  onPause: () => void
  onDirection: (direction: -1 | 1) => void
  onRate: (rate: number) => void
  onLive: () => void
}

export function SimulationControls({
  clock,
  mobileOpen: controlledMobileOpen,
  onMobileOpenChange,
  onPlay,
  onPause,
  onDirection,
  onRate,
  onLive,
}: Props) {
  const [internalMobileOpen, setInternalMobileOpen] = useState(false)
  const mobileOpen = controlledMobileOpen ?? internalMobileOpen
  const setMobileOpen = (next: boolean | ((open: boolean) => boolean)) => {
    const resolved = typeof next === 'function' ? next(mobileOpen) : next
    if (onMobileOpenChange) {
      onMobileOpenChange(resolved)
    } else {
      setInternalMobileOpen(resolved)
    }
  }
  const [rateOpen, setRateOpen] = useState(false)
  const rateContainerRef = useRef<HTMLDivElement>(null)
  const rateButtonRef = useRef<HTMLButtonElement>(null)
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    if (!rateOpen) return
    const handlePointerDown = (event: PointerEvent) => {
      if (rateContainerRef.current && !rateContainerRef.current.contains(event.target as Node)) {
        setRateOpen(false)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [rateOpen])

  const utc = Number.isFinite(clock.timestampMs) ? new Date(clock.timestampMs).toISOString().replace('T', ' ').slice(0, 19) + ' UTC' : 'Time unavailable'
  const button = 'rounded-md border border-slate-700 bg-slate-950/90 px-2 py-1 text-[11px] text-slate-200 hover:border-sky-400 focus-visible:outline-2 focus-visible:outline-sky-300'
  const dateTime = Number.isFinite(clock.timestampMs) ? new Date(clock.timestampMs).toISOString() : undefined
  const status = clock.live ? 'LIVE' : clock.direction === 0 ? 'PAUSED' : clock.direction < 0 ? 'REWIND' : 'PLAYING'

  const handleRateKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && rateOpen) {
      event.stopPropagation()
      setRateOpen(false)
      rateButtonRef.current?.focus()
      return
    }
    if (!rateOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      setRateOpen(true)
      const selectedIdx = SIMULATION_RATES.indexOf(clock.rate)
      window.requestAnimationFrame(() => {
        optionRefs.current[Math.max(0, selectedIdx)]?.focus()
      })
      return
    }
    if (rateOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      const currentIdx = optionRefs.current.findIndex((el) => el === document.activeElement)
      const step = event.key === 'ArrowDown' ? 1 : -1
      const nextIdx = (currentIdx + step + SIMULATION_RATES.length) % SIMULATION_RATES.length
      optionRefs.current[nextIdx]?.focus()
    }
  }

  return <>
    <button type="button" aria-expanded={mobileOpen} aria-controls="simulation-controls" onClick={() => setMobileOpen((open) => !open)} className="pointer-events-auto fixed right-3 top-[5.65rem] z-20 rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-[11px] font-medium text-slate-100 shadow-xl backdrop-blur-md focus-visible:outline-2 focus-visible:outline-sky-300 md:hidden">
      Simulation · {status}
    </button>
    <section id="simulation-controls" aria-label="Simulation controls" onKeyDown={(event) => { if (event.key === 'Escape') setMobileOpen(false) }} className={`${mobileOpen ? 'block' : 'hidden'} pointer-events-auto fixed right-3 top-[calc(5.65rem+42px)] z-20 w-[min(23rem,calc(100vw-1.5rem))] rounded-xl border border-slate-700/80 bg-slate-950/90 p-2.5 text-slate-100 shadow-xl backdrop-blur-md md:bottom-5 md:left-5 md:right-auto md:top-auto md:block`}>
    <div className="flex items-center justify-between gap-2"><time className="font-mono text-[11px] tabular-nums" dateTime={dateTime}>{utc}</time><span className="text-[10px] text-sky-300">{status}</span></div>
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      <button type="button" className={button} aria-label="Rewind simulation" title="Rewind" onClick={() => onDirection(-1)}><ControlIcon kind="rewind" /></button>
      <button type="button" className={button} aria-label={clock.direction === 0 ? 'Play simulation' : 'Pause simulation'} title={clock.direction === 0 ? 'Play' : 'Pause'} onClick={clock.direction === 0 ? onPlay : onPause}><ControlIcon kind={clock.direction === 0 ? 'play' : 'pause'} /></button>
      <button type="button" className={button} aria-label="Fast-forward simulation" title="Fast-forward" onClick={() => onDirection(1)}><ControlIcon kind="forward" /></button>
      <button type="button" className={button} aria-label="Live sync" title="Live sync" aria-pressed={clock.live} onClick={onLive}><ControlIcon kind="sync" /></button>
      <div ref={rateContainerRef} onKeyDown={handleRateKeyDown} className="relative ml-auto flex items-center gap-1 text-[10px] text-slate-400">
        <span>Rate</span>
        <button ref={rateButtonRef} type="button" aria-label="Simulation rate" aria-haspopup="listbox" aria-expanded={rateOpen} onClick={() => setRateOpen((open) => !open)} className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-300">{clock.rate}×</button>
        {rateOpen && (
          <div role="listbox" aria-label="Simulation rate options" className="absolute right-0 top-full z-50 mt-1 min-w-16 overflow-hidden rounded-md border border-slate-700 bg-slate-950 py-1 text-slate-100 shadow-xl">
            {SIMULATION_RATES.map((rate, idx) => (
              <button
                key={rate}
                ref={(el) => { optionRefs.current[idx] = el }}
                type="button"
                role="option"
                aria-selected={clock.rate === rate}
                onClick={() => { onRate(rate); setRateOpen(false); rateButtonRef.current?.focus() }}
                className={`block w-full px-3 py-1.5 text-left text-[11px] hover:bg-slate-800 focus-visible:bg-slate-800 focus-visible:outline-none ${clock.rate === rate ? 'text-sky-300' : ''}`}
              >
                {rate}×
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
    </section>
  </>
}
