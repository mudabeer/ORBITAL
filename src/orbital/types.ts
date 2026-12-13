import type { OMMJsonObject, SatRec } from 'satellite.js'

/** 3D Cartesian vector [x, y, z] in Three.js scene units. */
export type Vec3 = [number, number, number]

/** CelesTrak GP / OMM JSON record. */
export type OmmRecord = OMMJsonObject

/** Parsed satellite ready for SGP4 propagation, paired with key OMM metadata. */
export interface ParsedSatellite {
  name: string
  noradId: number
  objectId: string
  epoch: string
  inclinationDeg: number
  meanMotionRevPerDay: number
  orbitalPeriodMin: number
  satrec: SatRec
}

/** Propagated satellite state at a specific instant in time. */
export interface SatelliteState {
  latitudeDeg: number
  longitudeDeg: number
  altitudeKm: number
  /** Earth-Centered Fixed position mapped to Three.js scene coordinates. */
  position: Vec3
  /** Magnitude of ECI orbital velocity in km/s. */
  velocityKmS: number
  orbitalPeriodMin: number
  /** UTC epoch timestamp in milliseconds. */
  timestamp: number
}

