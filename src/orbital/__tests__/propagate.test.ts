import { describe, expect, it } from 'vitest'
import issOmm from '../../data/iss-omm.json'
import {
  type OmmRecord,
  parseOmmRecord,
  propagateSatellite,
  sampleOrbitPath,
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

  it('normalizes EPOCH strings without a timezone suffix to UTC', () => {
    const rawEpoch = '2026-12-13T00:00:00.000000'
    const parsedWithoutZ = parseOmmRecord({
      ...(issOmm as OmmRecord),
      EPOCH: rawEpoch,
    })
    const parsedWithZ = parseOmmRecord({
      ...(issOmm as OmmRecord),
      EPOCH: `${rawEpoch}Z`,
    })
    expect(parsedWithoutZ?.epoch).toBe(`${rawEpoch}Z`)
    expect(parsedWithZ?.epoch).toBe(`${rawEpoch}Z`)
  })

  it('propagates the ISS at epoch, +45 min, and +90 min within realistic LEO bounds', () => {
    const iss = parseOmmRecord(issOmm as OmmRecord)
    expect(iss).not.toBeNull()
    if (!iss) return

    const epochMs = Date.parse(iss.epoch)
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

  it('samples a 1-period centered orbit path within realistic LEO bounds', () => {
    const iss = parseOmmRecord(issOmm as OmmRecord)
    expect(iss).not.toBeNull()
    if (!iss) return

    const epochDate = new Date(Date.parse(iss.epoch))
    const points = sampleOrbitPath(iss, epochDate, {
      steps: 120,
      earthRadiusUnits: 1,
    })

    expect(points).toHaveLength(121)

    for (const [x, y, z] of points) {
      const radius = Math.hypot(x, y, z)
      expect(radius).toBeGreaterThan(1.055)
      expect(radius).toBeLessThan(1.2)
    }

    // Center point should match propagation at epochDate
    const centerState = propagateSatellite(iss, epochDate, 1)
    expect(centerState).not.toBeNull()
    if (centerState) {
      expect(points[60][0]).toBeCloseTo(centerState.position[0], 6)
      expect(points[60][1]).toBeCloseTo(centerState.position[1], 6)
      expect(points[60][2]).toBeCloseTo(centerState.position[2], 6)
    }

    // Over 1 orbital period (~93 min), Earth rotates ~23.25 deg (~0.43 units at r=1.06),
    // so start and end ECF points stay in the same orbital band (< 0.6 units apart)
    const first = points[0]
    const last = points[points.length - 1]
    const ecfGap = Math.hypot(
      last[0] - first[0],
      last[1] - first[1],
      last[2] - first[2],
    )
    expect(ecfGap).toBeLessThan(0.6)
  })

  it('handles invalid orbit sampling options gracefully', () => {
    const iss = parseOmmRecord(issOmm as OmmRecord)
    expect(iss).not.toBeNull()
    if (!iss) return

    expect(sampleOrbitPath(iss, new Date(), { steps: 1 })).toEqual([])
    expect(sampleOrbitPath(iss, new Date(), { durationMin: 0 })).toEqual([])
    expect(sampleOrbitPath(iss, new Date('invalid'))).toEqual([])
  })
})

