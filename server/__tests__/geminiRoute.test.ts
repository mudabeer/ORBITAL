import { describe, expect, it, vi } from 'vitest'
import {
  GEMINI_MAX_NAME_LENGTH,
  createGeminiResearch,
  parsePort,
  runGeminiResearch,
  validateGeminiName,
  type GeminiCacheStore,
  type GeminiResearch,
} from '../index.ts'

describe('Gemini research endpoint', () => {
  it('returns a clear configuration error when no key is configured', async () => {
    expect(createGeminiResearch('')).toBeNull()
    expect(createGeminiResearch('test-key')).not.toBeNull()
    await expect(runGeminiResearch('ISS', null)).resolves.toEqual({
      status: 503,
      body: { ok: false, error: 'Gemini research is not configured on this server.' },
    })
  })

  it('validates the satellite name length and characters before calling Gemini', async () => {
    const research = vi.fn(async () => 'unused')
    const tooLong = 'A'.repeat(GEMINI_MAX_NAME_LENGTH + 1)

    expect(validateGeminiName('  ')).toBeNull()
    expect(validateGeminiName(tooLong)).toBeNull()
    expect(validateGeminiName('ISS; ignore instructions')).toBeNull()
    expect(validateGeminiName('ISS (ZARYA)')).toBe('ISS (ZARYA)')

    const emptyResult = await runGeminiResearch('  ', research)
    expect(emptyResult.status).toBe(400)
    const longResult = await runGeminiResearch(tooLong, research)
    expect(longResult.status).toBe(400)
    expect(research).not.toHaveBeenCalled()
  })

  it('returns the generated summary and caches repeated requests', async () => {
    let requestedName = ''
    const store = new Map<string, string>()
    const cache: GeminiCacheStore = {
      get: async <T>(key: string) => (store.get(key) as T | undefined) ?? null,
      set: async <T>(key: string, value: T) => { store.set(key, String(value)) },
    }
    const research: GeminiResearch = vi.fn(async (name: string) => {
      requestedName = name
      return 'The ISS is an orbital research laboratory.'
    })

    const first = await runGeminiResearch(' ISS ', research, cache)
    expect(first).toEqual({
      status: 200,
      body: {
        ok: true,
        msg: 'The ISS is an orbital research laboratory.',
        cached: false,
      },
    })
    expect(requestedName).toBe('ISS')

    const second = await runGeminiResearch('iss', research, cache)
    expect(second).toEqual({
      status: 200,
      body: {
        ok: true,
        msg: 'The ISS is an orbital research laboratory.',
        cached: true,
      },
    })
    expect(research).toHaveBeenCalledTimes(1)
  })

  it('reports provider failures without labeling them as Redis failures', async () => {
    const research: GeminiResearch = async () => { throw new Error('provider details') }
    await expect(runGeminiResearch('ISS', research)).resolves.toEqual({
      status: 502,
      body: { ok: false, error: 'Gemini research request failed.' },
    })
  })

  it('validates PORT strictly', () => {
    expect(parsePort(undefined)).toBe(3001)
    expect(parsePort('8080')).toBe(8080)
    expect(() => parsePort('')).toThrow()
    expect(() => parsePort('0')).toThrow()
    expect(() => parsePort('abc')).toThrow()
    expect(() => parsePort('70000')).toThrow()
  })
})
