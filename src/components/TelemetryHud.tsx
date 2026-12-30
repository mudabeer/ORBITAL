import type { SatelliteState, TrackedSatellite } from '../orbital'
import {
  SATELLITE_GROUP_LABELS,
  type SatelliteDataStatus,
} from '../services/satelliteService'

interface TelemetryHudProps {
  satellite: TrackedSatellite | null
  telemetry: SatelliteState | null
  dataStatus: SatelliteDataStatus
  isFollowing: boolean
  onToggleFollow: () => void
  onClose: () => void
  orbitVisible: boolean
  onToggleOrbit: () => void
}

function formatCoordinate(value: number, posLabel: string, negLabel: string): string {
  const dir = value >= 0 ? posLabel : negLabel
  return `${Math.abs(value).toFixed(2)}° ${dir}`
}

function formatUtcTime(timestampMs: number): string {
  if (!Number.isFinite(timestampMs)) return 'Time unavailable'
  return `${new Date(timestampMs).toISOString().slice(11, 19)} UTC`
}

const ISO_EPOCH_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/

function formatEpoch(epoch: string): string {
  if (typeof epoch !== 'string' || !ISO_EPOCH_RE.test(epoch) || Number.isNaN(Date.parse(epoch))) {
    return 'Unknown'
  }
  return epoch.replace('T', ' ').slice(0, 16) + ' UTC'
}

/**
 * Floating dark Telemetry HUD displaying SGP4-calculated orbital telemetry,
 * camera follow controls, and explicit calculation/source notices.
 */
export function TelemetryHud({
  satellite,
  telemetry,
  dataStatus,
  isFollowing,
  onToggleFollow,
  onClose,
  orbitVisible,
  onToggleOrbit,
}: TelemetryHudProps) {
  if (!satellite || !telemetry) return null

  const groupLabel = SATELLITE_GROUP_LABELS[satellite.group]
  const sourceLabel =
    dataStatus === 'fallback'
      ? 'Bundled CelesTrak OMM (Fallback)'
      : 'CelesTrak OMM'

  return (
    <aside
      aria-label="Satellite telemetry"
      className="pointer-events-auto fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 max-h-[21dvh] overflow-y-auto rounded-xl border border-slate-800/80 bg-slate-950/85 p-3 text-slate-100 shadow-2xl backdrop-blur-md md:inset-x-auto md:right-5 md:bottom-5 md:max-h-none md:w-80 md:p-4"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-sm font-semibold tracking-wide text-slate-100">
              {satellite.name}
            </h2>
            <span className="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-sky-300">
              {groupLabel}
            </span>
          </div>
          <p className="mt-0.5 font-mono text-[11px] tracking-wider text-sky-400/90">
            NORAD {satellite.noradId}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close telemetry panel"
          className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-800/80 hover:text-slate-100"
        >
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
          </svg>
        </button>
      </div>

      {/* Follow Toggle */}
      <div className="mt-2 sm:mt-3">
        <button type="button" onClick={onToggleOrbit} aria-pressed={orbitVisible} className="mb-2 w-full rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-300 transition hover:border-sky-400/40 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-300">
          Orbit path: {orbitVisible ? 'Visible' : 'Hidden'}
        </button>
        <button
          type="button"
          onClick={onToggleFollow}
          aria-pressed={isFollowing}
          className={`flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium tracking-wide transition-colors ${
            isFollowing
              ? 'border-sky-400/50 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
              : 'border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-slate-600 hover:bg-slate-800/80 hover:text-slate-100'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isFollowing ? 'bg-sky-400 shadow-[0_0_8px_#38bdf8]' : 'bg-slate-500'
            }`}
          />
          {isFollowing ? 'Following Camera' : 'Follow Camera'}
        </button>
      </div>

      {/* Telemetry Grid */}
      <dl className="mt-2.5 grid grid-cols-3 gap-x-2 gap-y-1.5 border-t border-slate-800/80 pt-2.5 sm:mt-3.5 sm:grid-cols-2 sm:gap-x-4 sm:gap-y-2.5 sm:pt-3">
        <div>
          <dt className="text-[10px] uppercase tracking-wider text-slate-400">
            Latitude
          </dt>
          <dd className="mt-0.5 font-mono text-xs text-slate-100">
            {formatCoordinate(telemetry.latitudeDeg, 'N', 'S')}
          </dd>
        </div>

        <div>
          <dt className="text-[10px] uppercase tracking-wider text-slate-400">
            Longitude
          </dt>
          <dd className="mt-0.5 font-mono text-xs text-slate-100">
            {formatCoordinate(telemetry.longitudeDeg, 'E', 'W')}
          </dd>
        </div>

        <div>
          <dt className="text-[10px] uppercase tracking-wider text-slate-400">
            Altitude
          </dt>
          <dd className="mt-0.5 font-mono text-xs text-slate-100">
            {telemetry.altitudeKm.toFixed(1)} km
          </dd>
        </div>

        <div>
          <dt className="text-[10px] uppercase tracking-wider text-slate-400">
            Velocity
          </dt>
          <dd className="mt-0.5 font-mono text-xs text-slate-100">
            {telemetry.velocityKmS.toFixed(2)} km/s
          </dd>
        </div>

        <div>
          <dt className="text-[10px] uppercase tracking-wider text-slate-400">
            Inclination
          </dt>
          <dd className="mt-0.5 font-mono text-xs text-slate-100">
            {satellite.inclinationDeg.toFixed(2)}°
          </dd>
        </div>

        <div>
          <dt className="text-[10px] uppercase tracking-wider text-slate-400">
            Orbital Period
          </dt>
          <dd className="mt-0.5 font-mono text-xs text-slate-100">
            {telemetry.orbitalPeriodMin.toFixed(1)} min
          </dd>
        </div>
      </dl>

      {/* Scientific Honesty & Metadata Footer */}
      <div className="mt-2.5 space-y-0.5 border-t border-slate-800/80 pt-2 text-[10px] text-slate-400 sm:mt-3.5 sm:space-y-1 sm:pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <span>Calculated</span>
          <span className="font-mono text-slate-300">
            {formatUtcTime(telemetry.timestamp)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span>Source</span>
          <span
            className={
              dataStatus === 'fallback' ? 'text-amber-300' : 'text-slate-300'
            }
          >
            {sourceLabel}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span>OMM Epoch</span>
          <span className="font-mono text-slate-300">
            {formatEpoch(satellite.epoch)}
          </span>
        </div>
        <p className="pt-1 text-[10px] font-medium tracking-wide text-amber-300/85">
          SGP4 Calculated (not live telemetry)
        </p>
      </div>
    </aside>
  )
}

