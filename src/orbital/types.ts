import type { OMMJsonObject, SatRec } from 'satellite.js'

/** 3D Cartesian vector [x, y, z] in Three.js scene units. */
export type Vec3 = [number, number, number]

/** CelesTrak GP / OMM JSON record. */
export type OmmRecord = OMMJsonObject

/** Curated CelesTrak satellite group identifiers. */
export type SatelliteGroupId = 'stations' | 'weather' | 'science' | 'starlink'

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

/** Parsed satellite enriched with its primary CelesTrak group metadata. */
export interface TrackedSatellite extends ParsedSatellite {
  group: SatelliteGroupId
  groups: SatelliteGroupId[]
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

/** Configuration options for sampling a satellite's orbital trajectory arc. */
export interface SampleOrbitOptions {
  /** Number of segments along the arc (returns up to `steps + 1` points). Defaults to 120. */
  steps?: number
  /** Total time span in minutes centered on `date`. Defaults to 1 orbital period. */
  durationMin?: number
  /** Earth radius in Three.js scene units. Defaults to `DEFAULT_EARTH_RADIUS_UNITS`. */
  earthRadiusUnits?: number
}

