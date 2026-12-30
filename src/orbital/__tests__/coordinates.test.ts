import { describe, expect, it } from 'vitest'
import { EARTH_RADIUS_KM, ecfKmToScene, geodeticToScene } from '../index'

function expectVec3Close(
  actual: [number, number, number],
  expected: [number, number, number],
  precision = 6,
) {
  expect(actual[0]).toBeCloseTo(expected[0], precision)
  expect(actual[1]).toBeCloseTo(expected[1], precision)
  expect(actual[2]).toBeCloseTo(expected[2], precision)
}

describe('orbital coordinate transforms', () => {
  it('maps cardinal geodetic points to the Three.js globe axis convention', () => {
    // 0° lat, 0° lon (Prime Meridian) -> +X
    expectVec3Close(geodeticToScene(0, 0, 0), [1, 0, 0])

    // 0° lat, 90°E lon -> -Z
    expectVec3Close(geodeticToScene(0, 90, 0), [0, 0, -1])

    // 90°N lat (North Pole) -> +Y
    expectVec3Close(geodeticToScene(90, 0, 0), [0, 1, 0])

    // 0° lat, 180° lon -> -X
    expectVec3Close(geodeticToScene(0, 180, 0), [-1, 0, 0])
  })

  it('scales altitude relative to EARTH_RADIUS_KM and custom earthRadiusUnits', () => {
    const pos = geodeticToScene(0, 0, 420)
    const length = Math.hypot(pos[0], pos[1], pos[2])
    expect(length).toBeCloseTo((EARTH_RADIUS_KM + 420) / EARTH_RADIUS_KM, 6)
    expect(length).toBeCloseTo(1.0659, 3)

    const scaled = geodeticToScene(0, 90, 0, 2)
    expectVec3Close(scaled, [0, 0, -2])
  })

  it('maps ECF km vectors to scene units (+Y=North, +X=0°E, -Z=90°E)', () => {
    expectVec3Close(
      ecfKmToScene({ x: EARTH_RADIUS_KM, y: 0, z: 0 }),
      [1, 0, 0],
    )
    expectVec3Close(
      ecfKmToScene({ x: 0, y: EARTH_RADIUS_KM, z: 0 }),
      [0, 0, -1],
    )
    expectVec3Close(
      ecfKmToScene({ x: 0, y: 0, z: EARTH_RADIUS_KM }),
      [0, 1, 0],
    )
  })

  it('matches geodetic and negative lat/lon consistency', () => {
    const southWest = geodeticToScene(-90, -90, 0)
    expectVec3Close(southWest, [0, -1, 0])
  })
})

