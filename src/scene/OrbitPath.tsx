import { useEffect, useMemo, useState } from 'react'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { type ParsedSatellite, sampleOrbitPath } from '../orbital'
import { EARTH_RADIUS } from './constants'

interface OrbitPathProps {
  satellite: ParsedSatellite | null
  isSelected: boolean
}

interface DirectionMarker {
  position: THREE.Vector3
  quaternion: THREE.Quaternion
}

const ORBIT_STEPS = 120
const REFRESH_INTERVAL_MS = 30_000
const UP_AXIS = new THREE.Vector3(0, 1, 0)
const MARKER_COUNT = 8

/**
 * Renders a uniform 1-orbit SGP4 trajectory arc centered on the current time,
 * with small directional cones along the tangent indicating past-to-future travel.
 */
export function OrbitPath({ satellite, isSelected }: OrbitPathProps) {
  const [tickMs, setTickMs] = useState(() => Date.now())

  useEffect(() => {
    if (!isSelected || !satellite) return
    setTickMs(Date.now())
    const id = window.setInterval(() => {
      setTickMs(Date.now())
    }, REFRESH_INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [isSelected, satellite])

  const points = useMemo(() => {
    if (!isSelected || !satellite) return []
    return sampleOrbitPath(satellite, new Date(tickMs), {
      steps: ORBIT_STEPS,
      earthRadiusUnits: EARTH_RADIUS,
    })
  }, [isSelected, satellite, tickMs])

  const directionMarkers = useMemo<DirectionMarker[]>(() => {
    if (points.length < 3) return []

    const markers: DirectionMarker[] = []
    const stride = Math.floor(points.length / (MARKER_COUNT + 1))
    const centerIndex = Math.floor(points.length / 2)

    for (let m = 1; m <= MARKER_COUNT; m++) {
      let idx = m * stride
      // Avoid overlapping the satellite marker at the center of the arc
      if (Math.abs(idx - centerIndex) <= 3) {
        idx = idx < centerIndex ? idx - 4 : idx + 4
      }
      if (idx < 0 || idx >= points.length - 1) continue

      const current = new THREE.Vector3(...points[idx])
      const next = new THREE.Vector3(...points[idx + 1])
      const tangent = next.sub(current)
      if (tangent.lengthSq() < 1e-10) continue

      tangent.normalize()
      const quaternion = new THREE.Quaternion().setFromUnitVectors(UP_AXIS, tangent)
      markers.push({ position: current, quaternion })
    }

    return markers
  }, [points])

  if (!isSelected || points.length < 2) return null

  return (
    <group>
      <Line
        points={points}
        color="#38bdf8"
        lineWidth={1.25}
        transparent
        opacity={0.48}
        depthWrite={false}
      />

      {directionMarkers.map((marker, idx) => (
        <mesh
          key={idx}
          position={marker.position}
          quaternion={marker.quaternion}
        >
          <coneGeometry args={[0.0085, 0.024, 8]} />
          <meshBasicMaterial
            color="#7dd3fc"
            transparent
            opacity={0.78}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  )
}

