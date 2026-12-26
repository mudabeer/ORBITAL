import * as THREE from 'three'
import { geodeticToScene } from '../orbital/coordinates'

export type BoundaryFeature = { geometry: { type: string; coordinates: unknown } }

/** Decode compact delta-encoded Natural Earth longitude/latitude lines. */
export function decodeBoundaryLines(lines: number[][], scale = 10_000): [number, number][][] {
  return lines.map((encoded) => {
    if (encoded.length < 4) return []
    const decoded: [number, number][] = [[encoded[0] / scale, encoded[1] / scale]]
    for (let index = 2; index + 1 < encoded.length; index += 2) {
      const previous = decoded[decoded.length - 1]
      decoded.push([previous[0] + encoded[index] / scale, previous[1] + encoded[index + 1] / scale])
    }
    return decoded
  })
}

/** Convert Natural Earth line coordinates to non-indexed scene-space line segments. */
export function boundaryPositions(features: BoundaryFeature[], radius: number): number[] {
  const positions: number[] = []
  for (const feature of features) {
    if (!Array.isArray(feature.geometry.coordinates)) continue
    const lines = feature.geometry.type === 'LineString'
      ? [feature.geometry.coordinates as [number, number][]]
      : feature.geometry.type === 'MultiLineString'
        ? feature.geometry.coordinates as [number, number][][]
        : []
    for (const coordinates of lines) {
      for (let index = 1; index < coordinates.length; index++) {
        const [lonA, latA] = coordinates[index - 1]
        const [lonB, latB] = coordinates[index]
        if (![lonA, latA, lonB, latB].every(Number.isFinite) || Math.abs(lonB - lonA) > 180 || Math.abs(latA) > 90 || Math.abs(latB) > 90) continue
        positions.push(...geodeticToScene(latA, lonA, 0, radius), ...geodeticToScene(latB, lonB, 0, radius))
      }
    }
  }
  return positions
}

export function createBoundaryGeometry(features: BoundaryFeature[], radius: number): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(boundaryPositions(features, radius), 3))
  return geometry
}
