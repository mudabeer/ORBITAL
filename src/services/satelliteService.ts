import issOmm from '../data/iss-omm.json'
import {
  type OmmRecord,
  parseOmmRecord,
  type SatelliteGroupId,
  type TrackedSatellite,
} from '../orbital/index'

export type SatelliteDataStatus = 'live' | 'cached' | 'stale' | 'fallback'

export interface SatelliteDataset {
  satellites: TrackedSatellite[]
  fetchedAt: string
  status: SatelliteDataStatus
  errorMessage?: string
}

export interface ApiGroupResponse {
  group: SatelliteGroupId
  satellites: OmmRecord[]
  fetchedAt: string
  cacheStatus: 'live' | 'cached'
  stale: boolean
}

export interface ApiAllSatellitesResponse {
  groups: ApiGroupResponse[]
  fetchedAt: string
  cacheStatus: 'live' | 'cached'
  stale: boolean
}

export interface FetchSatellitesOptions {
  endpoint?: string
  fetchFn?: typeof fetch
  signal?: AbortSignal
}

export const SATELLITE_GROUP_LABELS: Record<SatelliteGroupId, string> = {
  stations: 'Space Stations',
  weather: 'Weather',
  science: 'Science',
  starlink: 'Starlink',
}

export function getFallbackSatelliteDataset(
  errorMessage?: string,
): SatelliteDataset {
  const parsed = parseOmmRecord(issOmm as OmmRecord)
  const satellites: TrackedSatellite[] = parsed
    ? [{ ...parsed, group: 'stations', groups: ['stations'] }]
    : []

  return {
    satellites,
    fetchedAt: parsed?.epoch ?? new Date().toISOString(),
    status: 'fallback',
    ...(errorMessage ? { errorMessage } : {}),
  }
}

export async function fetchSatellites(
  options: FetchSatellitesOptions = {},
): Promise<SatelliteDataset> {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '')
  const endpoint = options.endpoint ?? `${apiBaseUrl ?? ''}/api/satellites`
  const fetchFn = options.fetchFn ?? fetch

  try {
    const response = await fetchFn(endpoint, {
      headers: { Accept: 'application/json' },
      signal: options.signal,
    })

    if (!response.ok) {
      return getFallbackSatelliteDataset(
        `Proxy returned HTTP ${response.status}`,
      )
    }

    const payload = (await response.json()) as Partial<ApiAllSatellitesResponse>
    if (!payload || !Array.isArray(payload.groups)) {
      return getFallbackSatelliteDataset(
        'Invalid response payload from satellite proxy.',
      )
    }

    const byNoradId = new Map<number, TrackedSatellite>()

    for (const groupEntry of payload.groups) {
      if (
        !groupEntry ||
        !Array.isArray(groupEntry.satellites) ||
        typeof groupEntry.group !== 'string' ||
        !Object.prototype.hasOwnProperty.call(SATELLITE_GROUP_LABELS, groupEntry.group)
      ) {
        continue
      }

      for (const record of groupEntry.satellites) {
        const parsed = parseOmmRecord(record)
        if (!parsed) {
          continue
        }

        const existing = byNoradId.get(parsed.noradId)
        if (existing) {
          if (!existing.groups.includes(groupEntry.group)) {
            existing.groups.push(groupEntry.group)
          }
          continue
        }

        byNoradId.set(parsed.noradId, {
          ...parsed,
          group: groupEntry.group,
          groups: [groupEntry.group],
        })
      }
    }

    const satellites = Array.from(byNoradId.values())
    if (satellites.length === 0) {
      return getFallbackSatelliteDataset(
        'No valid satellite records returned from proxy.',
      )
    }

    const hasStaleGroup =
      payload.stale === true || payload.groups.some((g) => g.stale === true)
    const status: SatelliteDataStatus = hasStaleGroup
      ? 'stale'
      : payload.cacheStatus === 'live'
        ? 'live'
        : 'cached'

    return {
      satellites,
      fetchedAt:
        typeof payload.fetchedAt === 'string'
          ? payload.fetchedAt
          : new Date().toISOString(),
      status,
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    const message = error instanceof Error ? error.message : String(error)
    return getFallbackSatelliteDataset(message)
  }
}

