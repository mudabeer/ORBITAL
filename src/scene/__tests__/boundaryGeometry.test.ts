import { describe, expect, it } from 'vitest'
import { boundaryPositions, decodeBoundaryLines } from '../boundaryGeometry'

describe('country boundary conversion', () => {
  it('maps the prime meridian and equator to positive X on the globe', () => {
    const positions = boundaryPositions([{ geometry: { type: 'LineString', coordinates: [[0, 0], [90, 0]] } }], 1)
    expect(positions[0]).toBeCloseTo(1)
    expect(positions[1]).toBeCloseTo(0)
    expect(positions[2]).toBeCloseTo(0)
    expect(positions[3]).toBeCloseTo(0)
    expect(positions[4]).toBeCloseTo(0)
    expect(positions[5]).toBeCloseTo(-1)
  })

  it('drops seam-spanning edges and invalid coordinates', () => {
    expect(boundaryPositions([{ geometry: { type: 'LineString', coordinates: [[179, 0], [-179, 1], [0, 91]] } }], 1)).toEqual([])
  })

  it('decodes compact delta encoded line coordinates', () => {
    expect(decodeBoundaryLines([[120000, 350000, 100, -200]])).toEqual([[[12, 35], [12.01, 34.98]]])
  })

  it('handles MultiLineString and ignores short encoded lines', () => {
    const positions = boundaryPositions([{ geometry: { type: 'MultiLineString', coordinates: [[[0, 0], [90, 0]]] } }], 1)
    expect(positions.length).toBe(6)
    expect(decodeBoundaryLines([[100, 200]])).toEqual([[]])
  })
})
