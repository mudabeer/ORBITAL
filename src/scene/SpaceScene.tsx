import { Suspense } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Stars } from '@react-three/drei'
import * as THREE from 'three'
import { Earth } from './Earth'
import { IssMarker } from './IssMarker'
import {
  CAMERA_BASE_FOV,
  CAMERA_DEFAULT_POSITION,
  CAMERA_MAX_DISTANCE,
  CAMERA_MIN_DISTANCE,
} from './constants'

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

export function SpaceScene() {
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
    >
      <color attach="background" args={['#03060d']} />
      <ResponsiveCamera />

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
        <Earth />
      </Suspense>

      <IssMarker />

      <OrbitControls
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
