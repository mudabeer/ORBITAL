import { useEffect, useMemo, useRef, useState } from 'react'
import { type ThreeEvent, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Html } from '@react-three/drei'
import {
  type SatelliteGroupId,
  type TrackedSatellite,
  propagateSatellite,
} from '../orbital'
import { EARTH_RADIUS } from './constants'

interface SatelliteSwarmProps {
  satellites: TrackedSatellite[]
  simulationTimeRef: React.RefObject<number>
  selectedNoradId: number | null
  focusedNoradId: number | null
  onSelect: (satellite: TrackedSatellite) => void
}

const GROUP_COLORS: Record<SatelliteGroupId, string> = {
  stations: '#38bdf8',
  weather: '#34d399',
  science: '#a78bfa',
  starlink: '#cbd5e1',
}

const _dummy = new THREE.Object3D()
const _color = new THREE.Color()

/**
 * Renders all non-selected tracked satellites in a single THREE.InstancedMesh,
 * updating positions every frame via SGP4 without per-frame allocations.
 */
export function SatelliteSwarm({
  satellites,
  simulationTimeRef,
  selectedNoradId,
  focusedNoradId,
  onSelect,
}: SatelliteSwarmProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const lastPropagatedMsRef = useRef<number | null>(null)
  const dirtyRef = useRef(true)
  const [hovered, setHovered] = useState(false)
  const [hoveredSatellite, setHoveredSatellite] = useState<TrackedSatellite | null>(null)
  const [capacity, setCapacity] = useState(() => Math.max(satellites.length, 1))
  if (satellites.length > capacity) {
    setCapacity(satellites.length)
  }

  const focusedSatellite = useMemo(
    () => satellites.find((satellite) => satellite.noradId === focusedNoradId) ?? null,
    [satellites, focusedNoradId],
  )
  const tooltipSatellite = hoveredSatellite ?? focusedSatellite
  const tooltipRef = useRef<THREE.Group>(null)

  const visibleSatellites = useMemo(
    () => satellites.filter((sat) => sat.noradId !== selectedNoradId),
    [satellites, selectedNoradId],
  )

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered])

  useEffect(() => {
    const mesh = meshRef.current
    dirtyRef.current = true
    if (!mesh) return

    mesh.count = visibleSatellites.length
    for (let i = 0; i < visibleSatellites.length; i++) {
      const sat = visibleSatellites[i]
      _color.set(GROUP_COLORS[sat.group] ?? '#cbd5e1')
      mesh.setColorAt(i, _color)
    }
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true
    }
  }, [visibleSatellites, capacity])

  useEffect(() => {
    dirtyRef.current = true
  }, [tooltipSatellite])

  useFrame(() => {
    const mesh = meshRef.current
    if (!mesh || visibleSatellites.length === 0) return

    const simMs = simulationTimeRef.current
    if (!dirtyRef.current && lastPropagatedMsRef.current === simMs) return
    lastPropagatedMsRef.current = simMs
    dirtyRef.current = false

    const now = new Date(simMs)
    const targetNoradId = tooltipSatellite?.noradId ?? null
    mesh.count = visibleSatellites.length

    for (let i = 0; i < visibleSatellites.length; i++) {
      const sat = visibleSatellites[i]
      const state = propagateSatellite(sat, now, EARTH_RADIUS)
      if (state) {
        _dummy.position.set(
          state.position[0],
          state.position[1],
          state.position[2],
        )
        _dummy.scale.setScalar(1)
        if (targetNoradId !== null && sat.noradId === targetNoradId && tooltipRef.current) {
          tooltipRef.current.position.set(
            state.position[0],
            state.position[1],
            state.position[2],
          )
        }
      } else {
        _dummy.scale.setScalar(0)
      }
      _dummy.updateMatrix()
      mesh.setMatrixAt(i, _dummy.matrix)
    }

    mesh.instanceMatrix.needsUpdate = true
  })

  if (visibleSatellites.length === 0) return null

  const updateHoveredSatellite = (next: TrackedSatellite | null) => {
    setHoveredSatellite((prev) => (prev?.noradId === next?.noradId ? prev : next))
  }

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    if (event.instanceId === undefined) return
    const clicked = visibleSatellites[event.instanceId]
    if (clicked) {
      setHoveredSatellite(null)
      onSelect(clicked)
    }
  }

  return (
    <instancedMesh
      key={capacity}
      ref={meshRef}
      args={[undefined, undefined, capacity]}
      frustumCulled={false}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
        if (e.instanceId !== undefined) updateHoveredSatellite(visibleSatellites[e.instanceId] ?? null)
      }}
      onPointerMove={(e) => {
        if (e.instanceId !== undefined) updateHoveredSatellite(visibleSatellites[e.instanceId] ?? null)
      }}
      onPointerOut={() => { setHovered(false); updateHoveredSatellite(null) }}
    >
      <sphereGeometry args={[0.011, 10, 10]} />
      <meshBasicMaterial toneMapped={false} />
      {tooltipSatellite && <group ref={tooltipRef}><Html center distanceFactor={7} style={{ pointerEvents: 'none', whiteSpace: 'nowrap' }}><div className="rounded border border-sky-400/40 bg-slate-950/90 px-2 py-1 text-[10px] text-slate-100 shadow-lg">{tooltipSatellite.name}<span className="ml-2 font-mono text-sky-300">NORAD {tooltipSatellite.noradId}</span></div></Html></group>}
    </instancedMesh>
  )
}

