import { describe, expect, it, vi } from 'vitest'
import { matchesSatelliteGroups, matchesSatelliteSearch, normalizeSearch, parseFavoriteIds, readFavoriteIds, writeFavoriteIds } from '../explorerState'
import type { TrackedSatellite } from '../../orbital'

const satellite = { name: 'ISS (ZARYA)', noradId: 25544, group: 'stations', groups: ['stations', 'science'] } as TrackedSatellite

describe('explorer state helpers', () => {
  it('normalizes and matches names and NORAD IDs', () => {
    expect(normalizeSearch('  Iss ')).toBe('iss')
    expect(matchesSatelliteSearch(satellite, '  iss ')).toBe(true)
    expect(matchesSatelliteSearch(satellite, '25544')).toBe(true)
    expect(matchesSatelliteSearch(satellite, '')).toBe(true)
    expect(matchesSatelliteSearch(satellite, 'nope')).toBe(false)
  })

  it('matches all entries with no category and any available group otherwise', () => {
    expect(matchesSatelliteGroups(satellite, [])).toBe(true)
    expect(matchesSatelliteGroups(satellite, ['science'])).toBe(true)
    expect(matchesSatelliteGroups(satellite, ['weather'])).toBe(false)
  })

  it('deduplicates, validates, and filters favorite IDs', () => {
    expect(parseFavoriteIds('[25544,25544,-2,"x",999]', new Set([25544]))).toEqual([25544])
    expect(parseFavoriteIds('malformed')).toEqual([])
    expect(parseFavoriteIds('{"id":1}')).toEqual([])
  })

  it('degrades safely when browser storage throws', () => {
    vi.stubGlobal('window', { get localStorage() { throw new Error('storage unavailable') } })
    expect(readFavoriteIds()).toEqual([])
    expect(() => writeFavoriteIds([25544])).not.toThrow()
    vi.unstubAllGlobals()
  })
})
