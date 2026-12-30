import { describe, expect, it, vi } from 'vitest'
import {
  CelesTrakCache,
  DEFAULT_TTL_MS,
  InvalidGroupError,
  type OmmJsonRecord,
  type CelesTrakCacheOptions,
  STARLINK_MAX_ITEMS,
  UpstreamFetchError,
} from '../celestrakCache.ts'

function makeOmmRecord(noradId: number, name = `SAT-${noradId}`): OmmJsonRecord {
  return {
    OBJECT_NAME: name,
    OBJECT_ID: `2024-${String(noradId).padStart(3, '0')}A`,
    EPOCH: '2026-12-13T00:00:00.000000',
    MEAN_MOTION: 15.5,
    ECCENTRICITY: 0.0005,
    INCLINATION: 51.6,
    RA_OF_ASC_NODE: 120,
    ARG_OF_PERICENTER: 45,
    MEAN_ANOMALY: 10,
    NORAD_CAT_ID: noradId,
  }
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function createTestCache(options: Omit<CelesTrakCacheOptions, 'cacheStore'> = {}) {
  const values = new Map<string, unknown>()
  return new CelesTrakCache({
    ...options,
    cacheStore: {
      get: async <T>(key: string) => (values.get(key) as T | undefined) ?? null,
      set: async <T>(key: string, value: T) => { values.set(key, value) },
    },
  })
}

describe('CelesTrakCache', () => {
  it('fetches live data on cache miss and sets fetchedAt and cacheStatus=live', async () => {
    const now = Date.UTC(2026, 11, 13, 12, 0, 0)
    const records = [makeOmmRecord(25544, 'ISS (ZARYA)')]
    const fetchFn = vi.fn(async () => jsonResponse(records))

    const cache = createTestCache({
      fetchFn,
      nowFn: () => now,
    })

    const result = await cache.getGroup('stations')

    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(result).toEqual({
      group: 'stations',
      satellites: records,
      fetchedAt: '2026-12-13T12:00:00.000Z',
      cacheStatus: 'live',
      stale: false,
    })
  })

  it('serves cached data within the 2-hour TTL without calling upstream fetch', async () => {
    let now = Date.UTC(2026, 11, 13, 12, 0, 0)
    const records = [makeOmmRecord(25544, 'ISS (ZARYA)')]
    const fetchFn = vi.fn(async () => jsonResponse(records))

    const cache = createTestCache({
      fetchFn,
      nowFn: () => now,
    })

    await cache.getGroup('stations')
    now += DEFAULT_TTL_MS - 1000 // 1 second before TTL expiry

    const cachedResult = await cache.getGroup('stations')

    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(cachedResult).toEqual({
      group: 'stations',
      satellites: records,
      fetchedAt: '2026-12-13T12:00:00.000Z',
      cacheStatus: 'cached',
      stale: false,
    })
  })

  it('re-fetches after TTL expires and serves stale cache with stale=true if upstream fails', async () => {
    let now = Date.UTC(2026, 11, 13, 12, 0, 0)
    const initialRecords = [makeOmmRecord(25544, 'ISS (ZARYA)')]
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(initialRecords))
      .mockRejectedValueOnce(new Error('Network timeout'))

    const cache = createTestCache({
      fetchFn,
      nowFn: () => now,
    })

    await cache.getGroup('stations')
    now += DEFAULT_TTL_MS + 1

    const staleResult = await cache.getGroup('stations')

    expect(fetchFn).toHaveBeenCalledTimes(2)
    expect(staleResult).toEqual({
      group: 'stations',
      satellites: initialRecords,
      fetchedAt: '2026-12-13T12:00:00.000Z',
      cacheStatus: 'cached',
      stale: true,
    })
  })

  it('caps the starlink group to STARLINK_MAX_ITEMS', async () => {
    const manyStarlinks = Array.from({ length: 150 }, (_, idx) =>
      makeOmmRecord(50000 + idx, `STARLINK-${idx + 1}`),
    )
    const fetchFn = vi.fn(async () => jsonResponse(manyStarlinks))

    const cache = createTestCache({
      fetchFn,
      nowFn: () => Date.UTC(2026, 11, 13, 12, 0, 0),
    })

    const result = await cache.getGroup('starlink')

    expect(result.satellites).toHaveLength(STARLINK_MAX_ITEMS)
    expect(result.satellites[0].OBJECT_NAME).toBe('STARLINK-1')
    expect(result.satellites[STARLINK_MAX_ITEMS - 1].OBJECT_NAME).toBe(
      `STARLINK-${STARLINK_MAX_ITEMS}`,
    )
  })

  it('rejects unknown satellite groups with InvalidGroupError', async () => {
    const fetchFn = vi.fn()
    const cache = createTestCache({ fetchFn })

    await expect(cache.getGroup('debris')).rejects.toBeInstanceOf(
      InvalidGroupError,
    )
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('deduplicates concurrent in-flight requests for the same group', async () => {
    let resolveFetch!: (response: Response) => void
    const fetchFn = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve
        }),
    )

    const cache = createTestCache({
      fetchFn,
      nowFn: () => Date.UTC(2026, 11, 13, 12, 0, 0),
    })

    const p1 = cache.getGroup('weather')
    const p2 = cache.getGroup('weather')

    // Cache lookup is async; let both callers reach the in-flight request map.
    await Promise.resolve()
    expect(fetchFn).toHaveBeenCalledTimes(1)

    const records = [makeOmmRecord(33591, 'NOAA 19')]
    resolveFetch(jsonResponse(records))

    const [r1, r2] = await Promise.all([p1, p2])
    expect(r1).toEqual(r2)
    expect(r1.cacheStatus).toBe('live')
  })

  it('throws UpstreamFetchError when upstream fails and no cache exists', async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ error: 'down' }, 503))
    const cache = createTestCache({ fetchFn })

    await expect(cache.getGroup('science')).rejects.toBeInstanceOf(
      UpstreamFetchError,
    )
  })

  it('rejects empty arrays and malformed records without caching them', async () => {
    const emptyFetch = vi.fn(async () => jsonResponse([]))
    const emptyCache = createTestCache({ fetchFn: emptyFetch })
    await expect(emptyCache.getGroup('stations')).rejects.toBeInstanceOf(
      UpstreamFetchError,
    )

    const malformedFetch = vi.fn(async () => jsonResponse([{ bad: true }]))
    const malformedCache = createTestCache({ fetchFn: malformedFetch })
    await expect(malformedCache.getGroup('weather')).rejects.toBeInstanceOf(
      UpstreamFetchError,
    )
  })

  it('serves in-memory fallback when Redis throws after a successful fetch', async () => {
    let now = Date.UTC(2026, 11, 13, 12, 0, 0)
    let redisAvailable = true
    const records = [makeOmmRecord(25544, 'ISS (ZARYA)')]
    const fetchFn = vi.fn(async () => jsonResponse(records))

    const cache = new CelesTrakCache({
      fetchFn,
      nowFn: () => now,
      cacheStore: {
        get: async () => {
          if (!redisAvailable) throw new Error('Redis down')
          return null
        },
        set: async () => {
          if (!redisAvailable) throw new Error('Redis down')
        },
      },
    })

    await cache.getGroup('stations')
    redisAvailable = false
    now += 1000

    const fallback = await cache.getGroup('stations')
    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(fallback.cacheStatus).toBe('cached')
    expect(fallback.satellites).toEqual(records)
  })
})

