import type { SatelliteGroupId, TrackedSatellite } from '../orbital'

export const EXPLORER_GROUPS: SatelliteGroupId[] = [
  'stations', 'weather', 'science', 'starlink',
]

export function normalizeSearch(value: string): string {
  return value.trim().toLocaleLowerCase()
}

export function matchesSatelliteSearch(satellite: TrackedSatellite, query: string): boolean {
  const normalized = normalizeSearch(query)
  return normalized === '' || satellite.name.toLocaleLowerCase().includes(normalized) || String(satellite.noradId).includes(normalized)
}

export function matchesSatelliteGroups(satellite: TrackedSatellite, groups: SatelliteGroupId[]): boolean {
  return groups.length === 0 || groups.some((group) => satellite.group === group || satellite.groups.includes(group))
}

export function parseFavoriteIds(raw: string | null, availableIds?: Set<number>): number[] {
  if (!raw) return []
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return []
    return [...new Set(value.filter((id): id is number => Number.isSafeInteger(id) && id > 0 && (!availableIds || availableIds.has(id))))]
  } catch { return [] }
}

export function readFavoriteIds(availableIds?: Set<number>): number[] {
  try { return parseFavoriteIds(window.localStorage.getItem('orbital:favorites'), availableIds) } catch { return [] }
}

export function writeFavoriteIds(ids: number[]): void {
  try { window.localStorage.setItem('orbital:favorites', JSON.stringify([...new Set(ids.filter((id) => Number.isSafeInteger(id) && id > 0))])) } catch { /* Storage can be disabled or full. */ }
}
