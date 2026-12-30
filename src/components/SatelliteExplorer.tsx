import { useMemo, useState } from 'react'
import type { SatelliteGroupId, TrackedSatellite } from '../orbital'
import { SATELLITE_GROUP_LABELS } from '../services/satelliteService'
import { EXPLORER_GROUPS, matchesSatelliteGroups, matchesSatelliteSearch } from './explorerState'

interface Props {
  satellites: TrackedSatellite[]
  selectedNoradId: number | null
  favorites: number[]
  isLoading: boolean
  orbitVisible: boolean
  telemetryOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onSelect: (satellite: TrackedSatellite) => void
  onToggleFavorite: (noradId: number) => void
  onToggleOrbit: () => void
  onMarkerFocus: (noradId: number) => void
  onMarkerBlur: () => void
}

export function SatelliteExplorer({
  satellites,
  selectedNoradId,
  favorites,
  isLoading,
  orbitVisible,
  telemetryOpen = false,
  open: controlledOpen,
  onOpenChange,
  onSelect,
  onToggleFavorite,
  onToggleOrbit,
  onMarkerFocus,
  onMarkerBlur,
}: Props) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen ?? internalOpen
  const setOpen = (next: boolean | ((value: boolean) => boolean)) => {
    const resolved = typeof next === 'function' ? next(open) : next
    if (onOpenChange) {
      onOpenChange(resolved)
    } else {
      setInternalOpen(resolved)
    }
  }
  const [query, setQuery] = useState('')
  const [groups, setGroups] = useState<SatelliteGroupId[]>([])
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const results = useMemo(() => satellites.filter((sat) => matchesSatelliteSearch(sat, query) && matchesSatelliteGroups(sat, groups) && (!favoritesOnly || favorites.includes(sat.noradId))), [satellites, query, groups, favoritesOnly, favorites])
  const mobileBottomClass = telemetryOpen ? 'bottom-[calc(21dvh+1.5rem)]' : 'bottom-4'

  return <>
    <button type="button" aria-expanded={open} aria-controls="satellite-explorer" onClick={() => setOpen((value) => !value)} className="pointer-events-auto fixed left-4 top-[5.65rem] z-30 rounded-lg border border-white/15 bg-slate-950/85 px-3 py-2 text-xs font-semibold text-slate-100 shadow-lg backdrop-blur-md transition hover:border-sky-400/50 focus-visible:outline-2 focus-visible:outline-sky-300 md:left-10">
      {open ? 'Close Explorer' : 'Explore satellites'}
    </button>
    {open && <aside id="satellite-explorer" aria-label="Satellite Explorer" onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false) }} className={`pointer-events-auto fixed inset-x-3 top-[9rem] ${mobileBottomClass} z-30 flex max-h-[calc(100dvh-10rem)] flex-col rounded-xl border border-slate-700/80 bg-slate-950/90 p-3 text-slate-100 shadow-2xl backdrop-blur-lg sm:inset-x-auto sm:left-5 sm:top-28 sm:bottom-5 sm:w-80 md:left-10`}>
      <div className="mb-3 flex items-center justify-between"><div><h2 className="text-sm font-semibold">Satellite Explorer</h2><p className="text-[10px] text-slate-400">{satellites.length} tracked</p></div><button type="button" onClick={onToggleOrbit} disabled={selectedNoradId === null} aria-pressed={orbitVisible} className="rounded-md border border-slate-700 px-2 py-1 text-[10px] text-slate-300 transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-sky-300 disabled:opacity-40">Orbit {orbitVisible ? 'on' : 'off'}</button></div>
      <label className="sr-only" htmlFor="satellite-search">Search name or NORAD ID</label><input id="satellite-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name or NORAD ID" className="mb-2 w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs outline-none placeholder:text-slate-500 focus:border-sky-400" />
      <div className="mb-2 flex flex-wrap gap-1.5" aria-label="Satellite categories">{EXPLORER_GROUPS.map((group) => { const active = groups.includes(group); return <button key={group} type="button" aria-pressed={active} onClick={() => setGroups((current) => active ? current.filter((item) => item !== group) : [...current, group])} className={`rounded-full border px-2 py-1 text-[10px] transition focus-visible:outline-2 focus-visible:outline-sky-300 ${active ? 'border-sky-400/60 bg-sky-500/20 text-sky-200' : 'border-slate-700 text-slate-400 hover:text-slate-200'}`}>{SATELLITE_GROUP_LABELS[group]}</button> })}<button type="button" aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly((value) => !value)} className={`rounded-full border px-2 py-1 text-[10px] focus-visible:outline-2 focus-visible:outline-amber-300 ${favoritesOnly ? 'border-amber-400/60 bg-amber-500/15 text-amber-200' : 'border-slate-700 text-slate-400'}`}>★ Favorites</button></div>
      {results.length > 0 ? (
        <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain pr-1" aria-label="Tracked satellites" aria-busy={isLoading}>
          {results.map((satellite) => {
            const selected = satellite.noradId === selectedNoradId
            const favorite = favorites.includes(satellite.noradId)
            return (
              <li key={satellite.noradId} className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 transition ${selected ? 'border-sky-400/60 bg-sky-500/10' : 'border-transparent hover:border-slate-700 hover:bg-slate-900/80'}`}>
                <button type="button" aria-current={selected ? 'true' : undefined} onFocus={() => onMarkerFocus(satellite.noradId)} onBlur={onMarkerBlur} onClick={() => onSelect(satellite)} className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-sky-300">
                  <span className="block truncate text-xs font-medium">{satellite.name}</span>
                  <span className="mt-0.5 block truncate font-mono text-[10px] text-slate-400">NORAD {satellite.noradId} · {SATELLITE_GROUP_LABELS[satellite.group]}</span>
                </button>
                <button type="button" aria-label={`${favorite ? 'Remove' : 'Add'} ${satellite.name} ${favorite ? 'from' : 'to'} favorites`} aria-pressed={favorite} onClick={() => onToggleFavorite(satellite.noradId)} className="rounded p-1 text-sm focus-visible:outline-2 focus-visible:outline-amber-300">
                  {favorite ? '★' : '☆'}
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="px-2 py-5 text-center text-xs text-slate-400" role="status" aria-busy={isLoading}>
          {isLoading ? 'Loading satellites…' : favoritesOnly && favorites.length === 0 ? 'No favorites yet. Star a satellite to save it here.' : 'No satellites match these filters.'}
        </p>
      )}
    </aside>}
  </>
}
