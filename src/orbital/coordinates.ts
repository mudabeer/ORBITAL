import { DEG_TO_RAD, DEFAULT_EARTH_RADIUS_UNITS, EARTH_RADIUS_KM } from './constants'
import type { Vec3 } from './types'

/**
 * Maps an Earth-Centered Fixed (ECF) vector in kilometers to Three.js scene units.
 *
 * Scene convention:
 *   +Y = North Pole (ECF +Z)
 *   +X = 0 deg longitude / Prime Meridian (ECF +X)
 *   -Z = +90 deg E longitude (ECF +Y)
 */
export function ecfKmToScene(
  ecfKm: { x: number; y: number; z: number },
  earthRadiusUnits: number = DEFAULT_EARTH_RADIUS_UNITS,
): Vec3 {
  const scale = earthRadiusUnits / EARTH_RADIUS_KM
  return [
    ecfKm.x * scale,
    ecfKm.z * scale,
    -ecfKm.y * scale,
  ]
}

/**
 * Maps spherical geodetic coordinates (lat/lon in degrees, altitude in km)
 * to Three.js scene coordinates matching the globe's axis convention.
 */
export function geodeticToScene(
  latDeg: number,
  lonDeg: number,
  altKm: number = 0,
  earthRadiusUnits: number = DEFAULT_EARTH_RADIUS_UNITS,
): Vec3 {
  const r = ((EARTH_RADIUS_KM + altKm) / EARTH_RADIUS_KM) * earthRadiusUnits
  const lat = latDeg * DEG_TO_RAD
  const lon = lonDeg * DEG_TO_RAD
  const cosLat = Math.cos(lat)

  return [
    r * cosLat * Math.cos(lon),
    r * Math.sin(lat),
    -r * cosLat * Math.sin(lon),
  ]
}

