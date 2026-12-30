import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Stars } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { type TrackedSatellite, propagateSatellite } from '../orbital'
import { advanceClock, type SimulationClockState } from '../orbital/simulationClock'
import { Earth } from './Earth'
import { OrbitPath } from './OrbitPath'
import { SatelliteSwarm } from './SatelliteSwarm'
import { SelectedSatelliteMarker } from './SelectedSatelliteMarker'
import {
  CAMERA_BASE_FOV,
  CAMERA_DEFAULT_POSITION,
  CAMERA_MAX_DISTANCE,
  CAMERA_MIN_DISTANCE,
  EARTH_RADIUS,
} from './constants'

interface SpaceSceneProps {
  clockRef: React.RefObject<SimulationClockState>
  simulationTimeRef: React.RefObject<number>
  satellites: TrackedSatellite[]
  selectedSatellite: TrackedSatellite | null
  focusedMarkerNoradId: number | null
  selectedOrbitVisible: boolean
  isFollowing: boolean
  onSelectSatellite: (satellite: TrackedSatellite) => void
  onStopFollow: () => void
  onReady?: () => void
}

/** Advances the mutable simulation timestamp ref smoothly inside R3F's frame loop. */
function SimulationClockDriver({
  clockRef,
  simulationTimeRef,
}: {
  clockRef: React.RefObject<SimulationClockState>
  simulationTimeRef: React.RefObject<number>
}) {
  useFrame((_, delta) => {
    const current = clockRef.current
    if (current.live) {
      simulationTimeRef.current = Date.now()
    } else if (current.direction !== 0) {
      const next = advanceClock(
        { ...current, timestampMs: simulationTimeRef.current },
        delta * 1000,
      )
      simulationTimeRef.current = next.timestampMs
    }
  })
  return null
}

/** Fires once after Earth's textures resolve from Suspense and a frame is queued. */
function SceneReadyNotifier({ onReady }: { onReady?: () => void }) {
  const notifiedRef = useRef(false)

  useEffect(() => {
    if (notifiedRef.current || !onReady) return
    const rafId = window.requestAnimationFrame(() => {
      if (notifiedRef.current) return
      notifiedRef.current = true
      onReady()
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [onReady])

  return null
}

/** Widens vertical FOV on portrait viewports so Earth never clips horizontally. */
function ResponsiveCamera() {
  useFrame(({ camera, size }) => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return
    const aspect = size.width / Math.max(size.height, 1)
    const baseHalfTan = Math.tan(THREE.MathUtils.degToRad(CAMERA_BASE_FOV / 2))

    const targetFov =
      aspect < 1
        ? Math.min(THREE.MathUtils.radToDeg(2 * Math.atan(baseHalfTan / aspect)), 75)
        : CAMERA_BASE_FOV

    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = targetFov
      camera.updateProjectionMatrix()
    }
  })

  return null
}

interface CameraFollowControllerProps {
  satellite: TrackedSatellite | null
  simulationTimeRef: React.RefObject<number>
  isFollowing: boolean
  controlsRef: React.RefObject<OrbitControlsImpl | null>
}

const _satPos = new THREE.Vector3()
const _satDir = new THREE.Vector3()
const _camDir = new THREE.Vector3()

/** Smoothly aligns the camera over the followed satellite while preserving zoom. */
function CameraFollowController({
  satellite,
  simulationTimeRef,
  isFollowing,
  controlsRef,
}: CameraFollowControllerProps) {
  const focusDistanceRef = useRef<number | null>(null)
  const lastPropagatedMsRef = useRef<number | null>(null)
  const lastSatelliteRef = useRef<TrackedSatellite | null>(null)
  const lastSatDirRef = useRef<THREE.Vector3>(new THREE.Vector3())
  const hasValidTargetRef = useRef(false)

  useEffect(() => {
    if (!isFollowing) {
      focusDistanceRef.current = null
      hasValidTargetRef.current = false
    }
  }, [isFollowing])

  useFrame(({ camera }, delta) => {
    if (!isFollowing || !satellite) return

    const simMs = simulationTimeRef.current
    if (lastPropagatedMsRef.current !== simMs || lastSatelliteRef.current !== satellite) {
      lastPropagatedMsRef.current = simMs
      lastSatelliteRef.current = satellite

      const state = propagateSatellite(satellite, new Date(simMs), EARTH_RADIUS)
      if (!state) {
        hasValidTargetRef.current = false
        return
      }
      _satPos.set(state.position[0], state.position[1], state.position[2])
      if (_satPos.lengthSq() < 1e-8) {
        hasValidTargetRef.current = false
        return
      }
      lastSatDirRef.current.copy(_satPos).normalize()
      hasValidTargetRef.current = true
    }

    if (!hasValidTargetRef.current) return
    _satDir.copy(lastSatDirRef.current)

    const currentDist = THREE.MathUtils.clamp(
      camera.position.length(),
      CAMERA_MIN_DISTANCE,
      CAMERA_MAX_DISTANCE,
    )

    if (focusDistanceRef.current === null) {
      focusDistanceRef.current = currentDist > 3.1 ? 2.45 : currentDist
    } else if (Math.abs(currentDist - focusDistanceRef.current) > 0.01) {
      // Allow user wheel/pinch zoom to update the active follow distance
      focusDistanceRef.current = THREE.MathUtils.lerp(
        focusDistanceRef.current,
        currentDist,
        1 - Math.exp(-8 * Math.min(delta, 0.1)),
      )
    }

    _camDir.copy(camera.position).normalize()
    // Guard against exact antipodal vectors where lerp would pass through zero
    if (_camDir.dot(_satDir) < -0.999) {
      _camDir.x += 0.01
      _camDir.normalize()
    }

    const alpha = 1 - Math.exp(-3.5 * Math.min(delta, 0.1))
    _camDir.lerp(_satDir, alpha).normalize()

    const targetDist = THREE.MathUtils.lerp(
      currentDist,
      focusDistanceRef.current,
      alpha,
    )

    camera.position.copy(_camDir.multiplyScalar(targetDist))
    camera.lookAt(0, 0, 0)
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0)
    }
  })

  return null
}

export function SpaceScene({
  clockRef,
  simulationTimeRef,
  satellites,
  selectedSatellite,
  focusedMarkerNoradId,
  selectedOrbitVisible,
  isFollowing,
  onSelectSatellite,
  onStopFollow,
  onReady,
}: SpaceSceneProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const dragStartRef = useRef<{ x: number; y: number } | null>(null)
  const activePointersRef = useRef<Set<number>>(new Set())

  const clearPointer = (pointerId: number) => {
    activePointersRef.current.delete(pointerId)
    if (activePointersRef.current.size === 0) {
      dragStartRef.current = null
    }
  }

  return (
    <Canvas
      camera={{
        position: CAMERA_DEFAULT_POSITION,
        fov: CAMERA_BASE_FOV,
        near: 0.05,
        far: 120,
      }}
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      className="h-full w-full touch-none"
      onPointerDown={(e) => {
        activePointersRef.current.add(e.pointerId)
        if (activePointersRef.current.size === 1) {
          dragStartRef.current = { x: e.clientX, y: e.clientY }
        } else {
          // Multi-touch pinch zoom should not cancel camera follow
          dragStartRef.current = null
        }
      }}
      onPointerMove={(e) => {
        if (!isFollowing || activePointersRef.current.size !== 1 || !dragStartRef.current) return
        const dx = e.clientX - dragStartRef.current.x
        const dy = e.clientY - dragStartRef.current.y
        if (dx * dx + dy * dy > 16) {
          dragStartRef.current = null
          onStopFollow()
        }
      }}
      onPointerUp={(e) => clearPointer(e.pointerId)}
      onPointerCancel={(e) => clearPointer(e.pointerId)}
      onPointerLeave={(e) => clearPointer(e.pointerId)}
    >
      <color attach="background" args={['#03060d']} />
      <SimulationClockDriver clockRef={clockRef} simulationTimeRef={simulationTimeRef} />
      <ResponsiveCamera />
      <CameraFollowController
        satellite={selectedSatellite}
        simulationTimeRef={simulationTimeRef}
        isFollowing={isFollowing}
        controlsRef={controlsRef}
      />

      <Stars
        radius={45}
        depth={30}
        count={3200}
        factor={2.8}
        saturation={0.1}
        fade
        speed={0.3}
      />

      <Suspense fallback={null}>
        <Earth simulationTimeRef={simulationTimeRef} />
        <SceneReadyNotifier onReady={onReady} />
      </Suspense>

      <OrbitPath
        satellite={selectedSatellite}
        simulationTimeRef={simulationTimeRef}
        isSelected={selectedSatellite !== null && selectedOrbitVisible}
      />
      <SatelliteSwarm
        satellites={satellites}
        simulationTimeRef={simulationTimeRef}
        selectedNoradId={selectedSatellite?.noradId ?? null}
        focusedNoradId={focusedMarkerNoradId}
        onSelect={onSelectSatellite}
      />
      <SelectedSatelliteMarker
        satellite={selectedSatellite}
        simulationTimeRef={simulationTimeRef}
        showTooltip={focusedMarkerNoradId === selectedSatellite?.noradId}
      />

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
        minDistance={CAMERA_MIN_DISTANCE}
        maxDistance={CAMERA_MAX_DISTANCE}
        rotateSpeed={0.55}
        zoomSpeed={0.8}
      />
    </Canvas>
  )
}
