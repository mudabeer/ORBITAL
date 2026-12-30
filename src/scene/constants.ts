export { EARTH_RADIUS_KM } from '../orbital/constants'

/** Normalized Earth radius in Three.js scene units (1 unit = 6,371 km). */
export const EARTH_RADIUS = 1
export const ATMOSPHERE_RADIUS = 1.028

export const CAMERA_DEFAULT_POSITION: [number, number, number] = [0, 1.05, 3.85]
export const CAMERA_BASE_FOV = 42
export const CAMERA_MIN_DISTANCE = 1.35
export const CAMERA_MAX_DISTANCE = 9.0

const AXIAL_TILT_RAD = (23.44 * Math.PI) / 180

/**
 * Computes the unit vector pointing from Earth's center toward the Sun
 * in the Earth-Centered Fixed (ECF) scene frame:
 *   +Y = North Pole, +X = 0 deg lon (Prime Meridian), -Z = +90 deg E lon.
 */
export function getSunDirection(date: Date = new Date()): [number, number, number] {
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 0)
  const dayOfYear = (date.getTime() - startOfYear) / 86_400_000

  // Solar declination ranges [-23.44 deg, +23.44 deg], ~0 at March 22 (day 81)
  const declination = AXIAL_TILT_RAD * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81))

  // Subsolar longitude: 0 deg at 12:00 UTC, rotating 15 deg/hour westward
  const utcHours =
    date.getUTCHours() +
    date.getUTCMinutes() / 60 +
    date.getUTCSeconds() / 3600
  const subsolarLon = Math.PI - (utcHours / 24) * 2 * Math.PI

  const cosDec = Math.cos(declination)
  const x = cosDec * Math.cos(subsolarLon)
  const y = Math.sin(declination)
  const z = -cosDec * Math.sin(subsolarLon)

  return [x, y, z]
}

