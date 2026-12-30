import { useLayoutEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard, Html, Text } from '@react-three/drei'
import type * as THREE from 'three'
import { type TrackedSatellite, propagateSatellite } from '../orbital'
import { EARTH_RADIUS } from './constants'

interface SelectedSatelliteMarkerProps {
  satellite: TrackedSatellite | null
  simulationTimeRef: React.RefObject<number>
  showTooltip?: boolean
}

/**
 * Renders the currently selected satellite at its real-time SGP4-propagated
 * position with a distinct glowing beacon, pulsing halo, and label.
 */
export function SelectedSatelliteMarker({ satellite, simulationTimeRef, showTooltip = false }: SelectedSatelliteMarkerProps) {
  const groupRef = useRef<THREE.Group>(null)
  const haloRef = useRef<THREE.Mesh>(null)
  const elapsedRef = useRef(0)
  const lastPropagatedMsRef = useRef<number | null>(null)
  const lastSatelliteRef = useRef<TrackedSatellite | null>(null)
  const [hovered, setHovered] = useState(false)

  useLayoutEffect(() => {
    if (!satellite || !groupRef.current) return
    const simMs = simulationTimeRef.current
    const state = propagateSatellite(satellite, new Date(simMs), EARTH_RADIUS)
    if (state) {
      groupRef.current.position.set(
        state.position[0],
        state.position[1],
        state.position[2],
      )
    }
    lastPropagatedMsRef.current = simMs
    lastSatelliteRef.current = satellite
  }, [satellite, simulationTimeRef])

  useFrame((_, delta) => {
    if (!satellite || !groupRef.current) return

    elapsedRef.current += delta

    const simMs = simulationTimeRef.current
    if (lastPropagatedMsRef.current !== simMs || lastSatelliteRef.current !== satellite) {
      lastPropagatedMsRef.current = simMs
      lastSatelliteRef.current = satellite
      const state = propagateSatellite(satellite, new Date(simMs), EARTH_RADIUS)
      if (state) {
        groupRef.current.position.set(
          state.position[0],
          state.position[1],
          state.position[2],
        )
      }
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
    <group
      ref={groupRef}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        setHovered(false)
      }}
    >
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
      {(showTooltip || hovered) && <Html position={[0, 0.065, 0]} center distanceFactor={7} style={{ pointerEvents: 'none', whiteSpace: 'nowrap' }}><div className="rounded border border-sky-400/40 bg-slate-950/90 px-2 py-1 text-[10px] text-slate-100 shadow-lg">{satellite.name}<span className="ml-2 font-mono text-sky-300">NORAD {satellite.noradId}</span></div></Html>}
    </group>
  )
}

