import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard, Text } from '@react-three/drei'
import type * as THREE from 'three'
import { type TrackedSatellite, propagateSatellite } from '../orbital'
import { EARTH_RADIUS } from './constants'

interface SelectedSatelliteMarkerProps {
  satellite: TrackedSatellite | null
}

/**
 * Renders the currently selected satellite at its real-time SGP4-propagated
 * position with a distinct glowing beacon, pulsing halo, and label.
 */
export function SelectedSatelliteMarker({
  satellite,
}: SelectedSatelliteMarkerProps) {
  const groupRef = useRef<THREE.Group>(null)
  const haloRef = useRef<THREE.Mesh>(null)
  const elapsedRef = useRef(0)

  const initialPosition = useMemo<[number, number, number]>(() => {
    if (!satellite) return [0, 0, 0]
    return (
      propagateSatellite(satellite, new Date(), EARTH_RADIUS)?.position ?? [
        0, 0, 0,
      ]
    )
  }, [satellite])

  useFrame((_, delta) => {
    if (!satellite || !groupRef.current) return

    elapsedRef.current += delta

    const state = propagateSatellite(satellite, new Date(), EARTH_RADIUS)
    if (state) {
      groupRef.current.position.set(
        state.position[0],
        state.position[1],
        state.position[2],
      )
    }

    if (haloRef.current) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsedRef.current * 3.2)
      const scale = 1.15 + pulse * 0.45
      haloRef.current.scale.setScalar(scale)
      const mat = haloRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = 0.48 - pulse * 0.2
    }
  })

  if (!satellite) return null

  return (
    <group ref={groupRef} position={initialPosition}>
      {/* Core beacon */}
      <mesh>
        <sphereGeometry args={[0.015, 16, 16]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>

      {/* Subtle pulsing outer halo */}
      <mesh ref={haloRef}>
        <sphereGeometry args={[0.024, 16, 16]} />
        <meshBasicMaterial
          color="#7dd3fc"
          transparent
          opacity={0.32}
          depthWrite={false}
        />
      </mesh>

      <Billboard position={[0, 0.038, 0]}>
        <Text
          fontSize={0.028}
          letterSpacing={0.12}
          color="#f0f9ff"
          anchorX="center"
          anchorY="bottom"
          outlineWidth={0.0025}
          outlineColor="#020617"
        >
          {satellite.name}
        </Text>
      </Billboard>
    </group>
  )
}

