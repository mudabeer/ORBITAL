export const SIMULATION_RATES = [1, 10, 60, 100, 1000] as const
export type SimulationRate = (typeof SIMULATION_RATES)[number]
export type PlaybackDirection = -1 | 0 | 1

export interface SimulationClockState {
  timestampMs: number
  direction: PlaybackDirection
  lastDirection?: -1 | 1
  rate: SimulationRate
  live: boolean
}

export function createLiveClock(nowMs = Date.now()): SimulationClockState {
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now()
  return { timestampMs: safeNow, direction: 1, lastDirection: 1, rate: 1, live: true }
}

export function advanceClock(state: SimulationClockState, elapsedMs: number): SimulationClockState {
  if (!Number.isFinite(state.timestampMs) || !Number.isFinite(elapsedMs) || elapsedMs <= 0 || state.direction === 0) return state
  // Cap a frame to one second, preventing tab suspension from causing a large jump.
  const elapsed = Math.min(elapsedMs, 1000)
  const timestampMs = state.timestampMs + elapsed * state.rate * state.direction
  return Number.isFinite(timestampMs) ? { ...state, timestampMs, live: false } : state
}

export function setClockRate(state: SimulationClockState, rate: number): SimulationClockState {
  if (!(SIMULATION_RATES as readonly number[]).includes(rate)) return state
  const nextRate = rate as SimulationRate
  return { ...state, rate: nextRate, live: nextRate === 1 ? state.live : false }
}

export function playClock(state: SimulationClockState): SimulationClockState {
  const restoredDirection: -1 | 1 = state.direction !== 0 ? state.direction : (state.lastDirection ?? 1)
  return { ...state, direction: restoredDirection, lastDirection: restoredDirection, live: false }
}

export function pauseClock(state: SimulationClockState): SimulationClockState {
  const savedDirection: -1 | 1 = state.direction !== 0 ? state.direction : (state.lastDirection ?? 1)
  return { ...state, direction: 0, lastDirection: savedDirection, live: false }
}

export function setClockDirection(state: SimulationClockState, direction: -1 | 1): SimulationClockState {
  return { ...state, direction, lastDirection: direction, live: false }
}

export function syncClock(state: SimulationClockState, nowMs = Date.now()): SimulationClockState {
  if (!Number.isFinite(nowMs)) return state
  return { timestampMs: nowMs, direction: 1, lastDirection: 1, rate: 1, live: true }
}
