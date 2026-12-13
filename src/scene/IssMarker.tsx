import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard, Text } from '@react-three/drei'
import type * as THREE from 'three'
import issOmm from '../data/iss-omm.json'
import { type OmmRecord, parseOmmRecord, propagateSatellite } from '../orbital'
import { EARTH_RADIUS } from './constants'

/**
 * Renders the International Space Station (ISS) at its real-time SGP4-propagated
 * Earth-Centered Fixed (ECF) position with a subtle pulsing beacon and minimal label.
 */
export function IssMarker() {
  const groupRef = useRef<THREE.Group>(null)
  const haloRef = useRef<THREE.Mesh>(null)
  const elapsedRef = useRef(0)

  const iss = useMemo(() => parseOmmRecord(issOmm as OmmRecord), [])
  const initialPosition = useMemo<[number, number, number]>(() => {
    if (!iss) return [0, 0, 0]
    return propagateSatellite(iss, new Date(), EARTH_RADIUS)?.position ?? [0, 0, 0]
  }, [iss])

  useFrame((_, delta) => {
    if (!iss || !groupRef.current) return

    elapsedRef.current += delta

    const state = propagateSatellite(iss, new Date(), EARTH_RADIUS)
    if (state) {
      groupRef.current.position.set(
        state.position[0],
        state.position[1],
        state.position[2],
      )
    }

    if (haloRef.current) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsedRef.current * 3.2)
      const scale = 0.9 + pulse * 0.45
      haloRef.current.scale.setScalar(scale)
      const mat = haloRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = 0.36 - pulse * 0.2
    }
  })

  if (!iss) return null

  return (
    <group ref={groupRef} position={initialPosition}>
      {/* Core beacon */}
      <mesh>
        <sphereGeometry args={[0.011, 16, 16]} />
        <meshBasicMaterial color="#e0f2fe" />
      </mesh>

      {/* Subtle pulsing outer halo */}
      <mesh ref={haloRef}>
        <sphereGeometry args={[0.022, 16, 16]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.28}
          depthWrite={false}
        />
      </mesh>

      <Billboard position={[0, 0.036, 0]}>
        <Text
          fontSize={0.03}
          letterSpacing={0.14}
          color="#bae6fd"
          anchorX="center"
          anchorY="bottom"
          outlineWidth={0.0025}
          outlineColor="#020617"
        >
          ISS
        </Text>
      </Billboard>
    </group>
  )
}

