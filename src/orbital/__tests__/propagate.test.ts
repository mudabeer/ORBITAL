import { describe, expect, it } from 'vitest'
import issOmm from '../../data/iss-omm.json'
import {
  type OmmRecord,
  parseOmmRecord,
  propagateSatellite,
} from '../index'

describe('OMM parsing and SGP4 propagation', () => {
  it('parses the bundled ISS OMM record with accurate orbital metadata', () => {
    const iss = parseOmmRecord(issOmm as OmmRecord)
    expect(iss).not.toBeNull()
    expect(iss?.name).toBe('ISS (ZARYA)')
    expect(iss?.noradId).toBe(25544)
    expect(iss?.inclinationDeg).toBeCloseTo(51.6311, 4)
    expect(iss?.orbitalPeriodMin).toBeGreaterThan(92)
    expect(iss?.orbitalPeriodMin).toBeLessThan(93.5)
  })

  it('returns null for malformed or incomplete OMM records', () => {
    expect(parseOmmRecord({} as OmmRecord)).toBeNull()
    expect(
      parseOmmRecord({
        ...(issOmm as OmmRecord),
        OBJECT_NAME: '',
      }),
    ).toBeNull()
    expect(
      parseOmmRecord({
        ...(issOmm as OmmRecord),
        MEAN_MOTION: 0,
      }),
    ).toBeNull()
    expect(
      parseOmmRecord({
        ...(issOmm as OmmRecord),
        EPOCH: 'not-a-date',
      }),
    ).toBeNull()
  })

  it('propagates the ISS at epoch, +45 min, and +90 min within realistic LEO bounds', () => {
    const iss = parseOmmRecord(issOmm as OmmRecord)
    expect(iss).not.toBeNull()
    if (!iss) return

    const epochMs = Date.parse(`${iss.epoch}Z`)
    const offsetsMin = [0, 45, 90]

    for (const offsetMin of offsetsMin) {
      const date = new Date(epochMs + offsetMin * 60_000)
      const state = propagateSatellite(iss, date)

      expect(state).not.toBeNull()
      if (!state) continue

      // Latitude bounded by ISS inclination (~51.63°)
      expect(Math.abs(state.latitudeDeg)).toBeLessThanOrEqual(52)
      expect(state.longitudeDeg).toBeGreaterThanOrEqual(-180)
      expect(state.longitudeDeg).toBeLessThanOrEqual(180)

      // Realistic LEO altitude (380 - 460 km) and speed (7.4 - 7.9 km/s)
      expect(state.altitudeKm).toBeGreaterThan(380)
      expect(state.altitudeKm).toBeLessThan(460)
      expect(state.velocityKmS).toBeGreaterThan(7.4)
      expect(state.velocityKmS).toBeLessThan(7.9)

      // Scene position magnitude should match ~1.06 - 1.075 Earth radii
      const sceneRadius = Math.hypot(
        state.position[0],
        state.position[1],
        state.position[2],
      )
      expect(sceneRadius).toBeGreaterThan(1.055)
      expect(sceneRadius).toBeLessThan(1.075)
      expect(state.timestamp).toBe(date.getTime())
    }
  })
})

