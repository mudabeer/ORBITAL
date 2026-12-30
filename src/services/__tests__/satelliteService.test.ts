import { describe, expect, it, vi } from 'vitest'
import issOmm from '../../data/iss-omm.json'
import type { OmmRecord } from '../../orbital/index'
import {
  type ApiAllSatellitesResponse,
  fetchSatellites,
  getFallbackSatelliteDataset,
} from '../satelliteService'

function makeValidOmm(noradId: number, name: string): OmmRecord {
  return {
    ...(issOmm as OmmRecord),
    OBJECT_NAME: name,
    OBJECT_ID: `2026-${String(noradId).padStart(3, '0')}A`,
    NORAD_CAT_ID: noradId,
  }
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('satelliteService', () => {
  it('parses live groups, assigns group metadata, and deduplicates by noradId preserving primary group', async () => {
    const apiPayload: ApiAllSatellitesResponse = {
      fetchedAt: '2026-12-13T12:00:00.000Z',
      cacheStatus: 'live',
      stale: false,
      groups: [
        {
          group: 'stations',
          fetchedAt: '2026-12-13T12:00:00.000Z',
          cacheStatus: 'live',
          stale: false,
          satellites: [
            issOmm as OmmRecord,
            makeValidOmm(48274, 'CSS (TIANHE)'),
          ],
        },
        {
          group: 'science',
          fetchedAt: '2026-12-13T12:00:00.000Z',
          cacheStatus: 'live',
          stale: false,
          satellites: [
            issOmm as OmmRecord, // duplicate NORAD 25544 should keep primary group 'stations'
            makeValidOmm(20580, 'HST'),
            { ...(issOmm as OmmRecord), OBJECT_NAME: '' }, // invalid record skipped
          ],
        },
      ],
    }

    const fetchFn = vi.fn(async () => jsonResponse(apiPayload))
    const result = await fetchSatellites({ fetchFn })

    expect(fetchFn).toHaveBeenCalledWith(
      '/api/satellites',
      expect.objectContaining({
        headers: { Accept: 'application/json' },
      }),
    )
    expect(result.status).toBe('live')
    expect(result.fetchedAt).toBe('2026-12-13T12:00:00.000Z')
    expect(result.errorMessage).toBeUndefined()
    expect(result.satellites).toHaveLength(3)

    const iss = result.satellites.find((s) => s.noradId === 25544)
    expect(iss?.group).toBe('stations')
    expect(iss?.groups).toEqual(['stations', 'science'])

    const hst = result.satellites.find((s) => s.noradId === 20580)
    expect(hst?.group).toBe('science')
    expect(hst?.groups).toEqual(['science'])
  })

  it('maps cached and stale API responses accurately', async () => {
    const cachedPayload: ApiAllSatellitesResponse = {
      fetchedAt: '2026-12-13T10:00:00.000Z',
      cacheStatus: 'cached',
      stale: false,
      groups: [
        {
          group: 'stations',
          fetchedAt: '2026-12-13T10:00:00.000Z',
          cacheStatus: 'cached',
          stale: false,
          satellites: [issOmm as OmmRecord],
        },
      ],
    }

    const cachedResult = await fetchSatellites({
      fetchFn: vi.fn(async () => jsonResponse(cachedPayload)),
    })
    expect(cachedResult.status).toBe('cached')

    const stalePayload: ApiAllSatellitesResponse = {
      ...cachedPayload,
      stale: true,
    }
    const staleResult = await fetchSatellites({
      fetchFn: vi.fn(async () => jsonResponse(stalePayload)),
    })
    expect(staleResult.status).toBe('stale')
  })

  it('falls back to bundled ISS OMM on network error', async () => {
    const fetchFn = vi.fn(async () => {
      throw new Error('Failed to fetch')
    })

    const result = await fetchSatellites({ fetchFn })

    expect(result.status).toBe('fallback')
    expect(result.errorMessage).toBe('Failed to fetch')
    expect(result.satellites).toHaveLength(1)
    expect(result.satellites[0].noradId).toBe(25544)
    expect(result.satellites[0].name).toBe('ISS (ZARYA)')
    expect(result.satellites[0].group).toBe('stations')
  })

  it('falls back to bundled ISS OMM on HTTP 502 error or empty payload', async () => {
    const httpErrorResult = await fetchSatellites({
      fetchFn: vi.fn(async () =>
        jsonResponse({ error: 'Upstream failed' }, 502),
      ),
    })

    expect(httpErrorResult.status).toBe('fallback')
    expect(httpErrorResult.errorMessage).toBe('Proxy returned HTTP 502')
    expect(httpErrorResult.satellites).toHaveLength(1)
    expect(httpErrorResult.satellites[0].noradId).toBe(25544)

    const emptyResult = await fetchSatellites({
      fetchFn: vi.fn(async () =>
        jsonResponse({
          fetchedAt: '2026-12-13T12:00:00.000Z',
          cacheStatus: 'live',
          stale: false,
          groups: [],
        }),
      ),
    })

    expect(emptyResult.status).toBe('fallback')
    expect(emptyResult.satellites).toHaveLength(1)
    expect(emptyResult.satellites[0].noradId).toBe(25544)
  })

  it('provides synchronous fallback dataset with ISS', () => {
    const fallback = getFallbackSatelliteDataset('Offline')
    expect(fallback.status).toBe('fallback')
    expect(fallback.errorMessage).toBe('Offline')
    expect(fallback.satellites).toHaveLength(1)
    expect(fallback.satellites[0].noradId).toBe(25544)
  })

  it('rethrows AbortError instead of swallowing it as fallback', async () => {
    const fetchFn = vi.fn(async () => {
      throw new DOMException('Aborted', 'AbortError')
    })

    await expect(fetchSatellites({ fetchFn })).rejects.toThrow('Aborted')
  })

  it('skips unknown group entries and flags group-level stale data', async () => {
    const payload = {
      fetchedAt: '2026-12-13T12:00:00.000Z',
      cacheStatus: 'cached',
      stale: false,
      groups: [
        {
          group: 'unknown-group',
          fetchedAt: '2026-12-13T12:00:00.000Z',
          cacheStatus: 'cached',
          stale: false,
          satellites: [issOmm as OmmRecord],
        },
        {
          group: 'stations',
          fetchedAt: '2026-12-13T12:00:00.000Z',
          cacheStatus: 'cached',
          stale: true,
          satellites: [issOmm as OmmRecord],
        },
      ],
    }

    const result = await fetchSatellites({
      fetchFn: vi.fn(async () => jsonResponse(payload)),
    })
    expect(result.status).toBe('stale')
    expect(result.satellites).toHaveLength(1)
  })
})

