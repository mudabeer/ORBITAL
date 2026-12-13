import {
  SatRecError,
  degreesLat,
  degreesLong,
  eciToEcf,
  eciToGeodetic,
  gstime,
  json2satrec,
  propagate,
} from 'satellite.js'
import { DEFAULT_EARTH_RADIUS_UNITS, MINUTES_PER_DAY } from './constants'
import { ecfKmToScene } from './coordinates'
import type { OmmRecord, ParsedSatellite, SatelliteState } from './types'

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

/**
 * Parses a CelesTrak GP/OMM JSON record into a `ParsedSatellite`.
 * Returns `null` if required fields are missing, invalid, or SGP4 initialization fails.
 */
export function parseOmmRecord(omm: OmmRecord): ParsedSatellite | null {
  if (!omm || typeof omm !== 'object') {
    return null
  }

  const name = typeof omm.OBJECT_NAME === 'string' ? omm.OBJECT_NAME.trim() : ''
  const noradId = toFiniteNumber(omm.NORAD_CAT_ID)
  const inclinationDeg = toFiniteNumber(omm.INCLINATION)
  const meanMotion = toFiniteNumber(omm.MEAN_MOTION)

  if (
    !name ||
    noradId === null ||
    inclinationDeg === null ||
    meanMotion === null ||
    meanMotion <= 0 ||
    typeof omm.EPOCH !== 'string' ||
    Number.isNaN(Date.parse(omm.EPOCH))
  ) {
    return null
  }

  try {
    const satrec = json2satrec(omm)
    if (satrec.error !== SatRecError.None) {
      return null
    }

    return {
      name,
      noradId,
      objectId: typeof omm.OBJECT_ID === 'string' ? omm.OBJECT_ID : '',
      epoch: omm.EPOCH,
      inclinationDeg,
      meanMotionRevPerDay: meanMotion,
      orbitalPeriodMin: MINUTES_PER_DAY / meanMotion,
      satrec,
    }
  } catch {
    return null
  }
}

/**
 * Propagates a parsed satellite to the given `date` (defaults to `new Date()`)
 * using SGP4 and returns geodetic, scene-space, and velocity state.
 * Returns `null` if propagation fails (e.g., decayed orbit).
 */
export function propagateSatellite(
  sat: ParsedSatellite,
  date: Date = new Date(),
  earthRadiusUnits: number = DEFAULT_EARTH_RADIUS_UNITS,
): SatelliteState | null {
  const pv = propagate(sat.satrec, date)
  if (!pv || !pv.position || !pv.velocity) {
    return null
  }

  const { position: posEci, velocity: velEci } = pv
  if (
    !isFiniteNumber(posEci.x) ||
    !isFiniteNumber(posEci.y) ||
    !isFiniteNumber(posEci.z) ||
    !isFiniteNumber(velEci.x) ||
    !isFiniteNumber(velEci.y) ||
    !isFiniteNumber(velEci.z)
  ) {
    return null
  }

  const gmst = gstime(date)
  const posEcf = eciToEcf(posEci, gmst)
  const geodetic = eciToGeodetic(posEci, gmst)

  const latitudeDeg = degreesLat(geodetic.latitude)
  const longitudeDeg = degreesLong(geodetic.longitude)
  const altitudeKm = geodetic.height

  if (
    !isFiniteNumber(latitudeDeg) ||
    !isFiniteNumber(longitudeDeg) ||
    !isFiniteNumber(altitudeKm)
  ) {
    return null
  }

  const velocityKmS = Math.hypot(velEci.x, velEci.y, velEci.z)

  return {
    latitudeDeg,
    longitudeDeg,
    altitudeKm,
    position: ecfKmToScene(posEcf, earthRadiusUnits),
    velocityKmS,
    orbitalPeriodMin: sat.orbitalPeriodMin,
    timestamp: date.getTime(),
  }
}

