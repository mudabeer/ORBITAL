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
import type {
  OmmRecord,
  ParsedSatellite,
  SampleOrbitOptions,
  SatelliteState,
  Vec3,
} from './types'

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

const TIMEZONE_SUFFIX_RE = /(Z|[+-]\d{2}:\d{2})$/i

/**
 * Normalizes an ISO-like OMM EPOCH string to UTC by appending `Z`
 * when no explicit timezone offset is present.
 */
function normalizeEpochToUtc(epoch: string): string {
  const trimmed = epoch.trim()
  if (!trimmed) return ''
  return TIMEZONE_SUFFIX_RE.test(trimmed) ? trimmed : `${trimmed}Z`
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
  const normalizedEpoch = typeof omm.EPOCH === 'string' ? normalizeEpochToUtc(omm.EPOCH) : ''

  if (
    !name ||
    noradId === null ||
    inclinationDeg === null ||
    meanMotion === null ||
    meanMotion <= 0 ||
    !normalizedEpoch ||
    Number.isNaN(Date.parse(normalizedEpoch))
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
      epoch: normalizedEpoch,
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

/**
 * Samples a satellite's SGP4 orbital trajectory centered on `date`
 * (`[-durationMin / 2, +durationMin / 2]`), returning scene-space ECF points.
 */
export function sampleOrbitPath(
  sat: ParsedSatellite,
  date: Date = new Date(),
  options: SampleOrbitOptions = {},
): Vec3[] {
  const steps = Math.floor(options.steps ?? 120)
  const durationMin = options.durationMin ?? sat.orbitalPeriodMin
  const earthRadiusUnits = options.earthRadiusUnits ?? DEFAULT_EARTH_RADIUS_UNITS

  if (
    steps < 2 ||
    !Number.isFinite(durationMin) ||
    durationMin <= 0 ||
    !Number.isFinite(earthRadiusUnits) ||
    earthRadiusUnits <= 0
  ) {
    return []
  }

  const centerMs = date.getTime()
  if (!Number.isFinite(centerMs)) {
    return []
  }

  const spanMs = durationMin * 60_000
  const startMs = centerMs - spanMs / 2
  const points: Vec3[] = []

  for (let i = 0; i <= steps; i++) {
    const sampleDate = new Date(startMs + (i / steps) * spanMs)
    const state = propagateSatellite(sat, sampleDate, earthRadiusUnits)
    if (state) {
      points.push(state.position)
    }
  }

  return points
}

