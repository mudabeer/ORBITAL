import { describe, expect, it } from 'vitest'
import { createGeminiResearch, runGeminiResearch, type GeminiResearch } from '../index.ts'

describe('Gemini research endpoint', () => {
  it('returns a clear configuration error when no key is configured', async () => {
    expect(createGeminiResearch('')).toBeNull()
    expect(createGeminiResearch('test-key')).not.toBeNull()
    await expect(runGeminiResearch('ISS', null)).resolves.toEqual({
      status: 503,
      body: { ok: false, error: 'Gemini research is not configured on this server.' },
    })
  })

  it('validates the satellite name before calling Gemini', async () => {
    const research = async () => 'unused'
    await expect(runGeminiResearch('  ', research)).resolves.toEqual({
      status: 400,
      body: { error: 'Query parameter "name" must be a non-empty string.' },
    })
  })

  it('returns the generated summary for a satellite name', async () => {
    let requestedName = ''
    const research: GeminiResearch = async (name) => {
      requestedName = name
      return 'The ISS is an orbital research laboratory.'
    }
    await expect(runGeminiResearch(' ISS ', research)).resolves.toEqual({
      status: 200,
      body: {
      ok: true,
      msg: 'The ISS is an orbital research laboratory.',
      },
    })
    expect(requestedName).toBe('ISS')
  })

  it('reports provider failures without labeling them as Redis failures', async () => {
    const research: GeminiResearch = async () => { throw new Error('provider details') }
    await expect(runGeminiResearch('ISS', research)).resolves.toEqual({
      status: 502,
      body: { ok: false, error: 'Gemini research request failed.' },
    })
  })
})
