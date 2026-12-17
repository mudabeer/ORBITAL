import type { SatelliteDataStatus } from '../services/satelliteService'

interface DataStatusBadgeProps {
  satelliteCount: number
  status: SatelliteDataStatus
  fetchedAt: string
  isLoading?: boolean
  errorMessage?: string
}

const STATUS_CONFIG: Record<
  SatelliteDataStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  live: {
    label: 'Live',
    dotClass: 'bg-emerald-400 shadow-[0_0_8px_#34d399]',
    badgeClass: 'border-slate-700/80 text-slate-200',
  },
  cached: {
    label: 'Cached',
    dotClass: 'bg-sky-400 shadow-[0_0_8px_#38bdf8]',
    badgeClass: 'border-slate-700/80 text-slate-200',
  },
  stale: {
    label: 'Stale',
    dotClass: 'bg-amber-400 shadow-[0_0_8px_#fbbf24]',
    badgeClass: 'border-amber-500/40 text-amber-200',
  },
  fallback: {
    label: 'Offline Fallback',
    dotClass: 'bg-amber-400 shadow-[0_0_8px_#fbbf24]',
    badgeClass: 'border-amber-500/40 text-amber-200',
  },
}

function formatFetchedAtUtc(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp)
  if (Number.isNaN(parsed.getTime())) {
    return 'UTC'
  }
  return `${parsed.toISOString().slice(11, 16)} UTC`
}

/**
 * Compact dark status pill displaying tracked satellite count,
 * CelesTrak cache freshness, and UTC fetch timestamp.
 */
export function DataStatusBadge({
  satelliteCount,
  status,
  fetchedAt,
  isLoading = false,
  errorMessage,
}: DataStatusBadgeProps) {
  const config = STATUS_CONFIG[status]
  const countLabel = `${satelliteCount} ${satelliteCount === 1 ? 'satellite' : 'satellites'}`
  const timeLabel = formatFetchedAtUtc(fetchedAt)

  return (
    <div
      role="status"
      aria-live="polite"
      title={errorMessage ?? `CelesTrak data status: ${config.label}`}
      className={`inline-flex items-center gap-2 rounded-full border bg-slate-950/85 px-3 py-1 text-[11px] font-medium tracking-wide backdrop-blur-md ${config.badgeClass}`}
    >
      <span
        className={`h-2 w-2 shrink-0 rounded-full ${
          isLoading ? 'animate-pulse bg-sky-400' : config.dotClass
        }`}
      />
      <span>{isLoading ? 'Syncing…' : config.label}</span>
      <span className="text-slate-600" aria-hidden="true">
        •
      </span>
      <span className="font-mono text-slate-300">{countLabel}</span>
      <span
        className="hidden text-slate-600 sm:inline"
        aria-hidden="true"
      >
        •
      </span>
      <span className="hidden font-mono text-slate-400 sm:inline">
        {timeLabel}
      </span>
    </div>
  )
}

