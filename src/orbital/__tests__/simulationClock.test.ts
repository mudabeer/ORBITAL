import { describe, expect, it } from 'vitest'
import { advanceClock, createLiveClock, pauseClock, playClock, setClockDirection, setClockRate, syncClock } from '../simulationClock'

describe('simulation clock', () => {
  it('starts live at the supplied UTC timestamp and advances independently of frame cadence', () => {
    const clock = createLiveClock(1_000)
    expect(clock).toMatchObject({ timestampMs: 1_000, direction: 1, rate: 1, live: true })
    expect(advanceClock(clock, 250).timestampMs).toBe(1_250)
  })

  it('supports every rate and preserves pause when the rate changes', () => {
    for (const rate of [1, 10, 60, 100, 1000]) {
      const paused = setClockRate(pauseClock(createLiveClock(0)), rate)
      expect(paused.rate).toBe(rate)
      expect(paused.direction).toBe(0)
      expect(advanceClock(paused, 1000).timestampMs).toBe(0)
    }
  })

  it('rewinds and fast-forwards, resumes, and live sync restores 1x forward playback', () => {
    const clock = createLiveClock(10_000)
    const rate = setClockRate(clock, 60)
    expect(advanceClock(setClockDirection(rate, -1), 100).timestampMs).toBe(4_000)
    expect(advanceClock(setClockDirection(rate, 1), 100).timestampMs).toBe(16_000)
    expect(playClock(pauseClock(rate)).direction).toBe(1)
    expect(syncClock(pauseClock(rate), 20_000)).toMatchObject({ timestampMs: 20_000, direction: 1, rate: 1, live: true })
  })

  it('caps tab suspension and ignores invalid elapsed values and invalid sync times', () => {
    const clock = createLiveClock(100)
    expect(advanceClock(clock, 100_000).timestampMs).toBe(1_100)
    expect(advanceClock(clock, Number.NaN)).toBe(clock)
    expect(syncClock(clock, Number.POSITIVE_INFINITY)).toBe(clock)
  })

  it('exits live mode when selecting a non-1x rate and preserves rewind direction across pause/play', () => {
    const live = createLiveClock(1_000)
    const fast = setClockRate(live, 10)
    expect(fast.live).toBe(false)
    expect(fast.rate).toBe(10)

    expect(setClockRate(live, 999)).toBe(live)
    expect(Number.isFinite(createLiveClock(Number.NaN).timestampMs)).toBe(true)

    const rewinding = setClockDirection(live, -1)
    const paused = pauseClock(rewinding)
    expect(paused.direction).toBe(0)
    expect(paused.lastDirection).toBe(-1)
    const resumed = playClock(paused)
    expect(resumed.direction).toBe(-1)
  })
})
