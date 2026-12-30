import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { type ParsedSatellite, sampleOrbitPath } from '../orbital'
import { EARTH_RADIUS } from './constants'

interface OrbitPathProps {
  satellite: ParsedSatellite | null
  simulationTimeRef: React.RefObject<number>
  isSelected: boolean
}

const ORBIT_STEPS = 120
const ORBIT_RECOMPUTE_INTERVAL_MS = 5000
const UP_AXIS = new THREE.Vector3(0, 1, 0)
const MARKER_COUNT = 8
const _dummy = new THREE.Object3D()
const _current = new THREE.Vector3()
const _next = new THREE.Vector3()
const _tangent = new THREE.Vector3()

/**
 * Renders a uniform 1-orbit SGP4 trajectory arc centered on the current time,
 * with shared instanced directional cones indicating past-to-future travel.
 */
export function OrbitPath({ satellite, simulationTimeRef, isSelected }: OrbitPathProps) {
  const [orbitMs, setOrbitMs] = useState<number | null>(null)
  const lastOrbitMsRef = useRef<number | null>(null)
  const conesRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    const simMs = simulationTimeRef.current
    lastOrbitMsRef.current = simMs
    setOrbitMs(simMs)
  }, [satellite, isSelected, simulationTimeRef])

  useFrame(() => {
    if (!isSelected || !satellite) return
    const simMs = simulationTimeRef.current
    if (lastOrbitMsRef.current === null || Math.abs(simMs - lastOrbitMsRef.current) >= ORBIT_RECOMPUTE_INTERVAL_MS) {
      lastOrbitMsRef.current = simMs
      setOrbitMs(simMs)
    }
  })

  const points = useMemo(() => {
    if (!isSelected || !satellite || orbitMs === null) return []
    return sampleOrbitPath(satellite, new Date(orbitMs), {
      steps: ORBIT_STEPS,
      earthRadiusUnits: EARTH_RADIUS,
    })
  }, [isSelected, satellite, orbitMs])

  const markerMatrices = useMemo<THREE.Matrix4[]>(() => {
    if (points.length < 3) return []

    const matrices: THREE.Matrix4[] = []
    const stride = Math.floor(points.length / (MARKER_COUNT + 1))
    const centerIndex = Math.floor(points.length / 2)

    for (let m = 1; m <= MARKER_COUNT; m++) {
      let idx = m * stride
      // Avoid overlapping the satellite marker at the center of the arc
      if (Math.abs(idx - centerIndex) <= 3) {
        idx = idx < centerIndex ? idx - 4 : idx + 4
      }
      if (idx < 0 || idx >= points.length - 1) continue

      _current.set(...points[idx])
      _next.set(...points[idx + 1])
      _tangent.copy(_next).sub(_current)
      if (_tangent.lengthSq() < 1e-10) continue

      _tangent.normalize()
      _dummy.position.copy(_current)
      _dummy.quaternion.setFromUnitVectors(UP_AXIS, _tangent)
      _dummy.scale.setScalar(1)
      _dummy.updateMatrix()
      matrices.push(_dummy.matrix.clone())
    }

    return matrices
  }, [points])

  useEffect(() => {
    const mesh = conesRef.current
    if (!mesh) return
    mesh.count = markerMatrices.length
    for (let i = 0; i < markerMatrices.length; i++) {
      mesh.setMatrixAt(i, markerMatrices[i])
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [markerMatrices])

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

      <instancedMesh
        ref={conesRef}
        args={[undefined, undefined, MARKER_COUNT]}
        frustumCulled={false}
      >
        <coneGeometry args={[0.0085, 0.024, 8]} />
        <meshBasicMaterial
          color="#7dd3fc"
          transparent
          opacity={0.78}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  )
}

