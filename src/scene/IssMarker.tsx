import { useEffect, useMemo, useRef, useState } from 'react'
import { type ThreeEvent, useFrame } from '@react-three/fiber'
import { Billboard, Text } from '@react-three/drei'
import type * as THREE from 'three'
import { type ParsedSatellite, propagateSatellite } from '../orbital'
import { EARTH_RADIUS } from './constants'

interface IssMarkerProps {
  satellite: ParsedSatellite | null
  isSelected: boolean
  onSelect: () => void
}

/**
 * Renders the International Space Station (ISS) at its real-time SGP4-propagated
 * Earth-Centered Fixed (ECF) position with click-to-select, pulsing beacon, and label.
 */
export function IssMarker({ satellite, isSelected, onSelect }: IssMarkerProps) {
  const groupRef = useRef<THREE.Group>(null)
  const haloRef = useRef<THREE.Mesh>(null)
  const elapsedRef = useRef(0)
  const [hovered, setHovered] = useState(false)

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered])

  const initialPosition = useMemo<[number, number, number]>(() => {
    if (!satellite) return [0, 0, 0]
    return propagateSatellite(satellite, new Date(), EARTH_RADIUS)?.position ?? [0, 0, 0]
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
      const baseScale = isSelected ? 1.15 : hovered ? 1.05 : 0.9
      const scale = baseScale + pulse * 0.45
      haloRef.current.scale.setScalar(scale)
      const mat = haloRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = (isSelected ? 0.48 : hovered ? 0.42 : 0.36) - pulse * 0.2
    }
  })

  if (!satellite) return null

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    onSelect()
  }

  return (
    <group ref={groupRef} position={initialPosition}>
      {/* Invisible hit target for reliable clicking when zoomed out */}
      <mesh
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[0.06, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Core beacon */}
      <mesh>
        <sphereGeometry args={[isSelected ? 0.014 : 0.011, 16, 16]} />
        <meshBasicMaterial color={isSelected || hovered ? '#ffffff' : '#e0f2fe'} />
      </mesh>

      {/* Subtle pulsing outer halo */}
      <mesh ref={haloRef}>
        <sphereGeometry args={[0.022, 16, 16]} />
        <meshBasicMaterial
          color={isSelected ? '#7dd3fc' : '#38bdf8'}
          transparent
          opacity={0.28}
          depthWrite={false}
        />
      </mesh>

      <Billboard position={[0, 0.036, 0]}>
        <Text
          fontSize={0.03}
          letterSpacing={0.14}
          color={isSelected || hovered ? '#f0f9ff' : '#bae6fd'}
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
