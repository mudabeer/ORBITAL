import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { ATMOSPHERE_RADIUS, EARTH_RADIUS, getSunDirection } from './constants'
import { createBoundaryGeometry, decodeBoundaryLines } from './boundaryGeometry'
import boundaryData from './data/natural-earth-10m-boundaries.json'

const boundaryFeatures = decodeBoundaryLines(boundaryData.lines).map((coordinates) => ({
  geometry: { type: 'LineString', coordinates },
}))

const EARTH_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`

const EARTH_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform sampler2D uSpecularMap;
  uniform sampler2D uNormalMap;
  uniform vec3 uSunDirection;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;

  // Perturb surface normal using tangent-space normal map via screen-space derivatives
  vec3 perturbNormal(vec3 N, vec2 uv) {
    vec3 mapN = texture2D(uNormalMap, uv).xyz * 2.0 - 1.0;
    mapN.xy *= 0.45;

    vec3 dp1 = dFdx(vWorldPos);
    vec3 dp2 = dFdy(vWorldPos);
    vec2 duv1 = dFdx(uv);
    vec2 duv2 = dFdy(uv);

    vec3 dp2perp = cross(dp2, N);
    vec3 dp1perp = cross(N, dp1);
    vec3 T = dp2perp * duv1.x + dp1perp * duv2.x;
    vec3 B = dp2perp * duv1.y + dp1perp * duv2.y;

    float invmax = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-8));
    mat3 TBN = mat3(T * invmax, B * invmax, N);
    return normalize(TBN * mapN);
  }

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDirection);
    vec3 pN = perturbNormal(N, vUv);

    vec3 dayColor = texture2D(uDayMap, vUv).rgb;
    vec3 nightColor = texture2D(uNightMap, vUv).rgb;
    float specMask = texture2D(uSpecularMap, vUv).r;

    float sunDot = dot(N, L);
    float dayFactor = smoothstep(-0.14, 0.18, sunDot);
    float diffuse = max(dot(pN, L), 0.0);

    // Sunlit surface + ocean specular highlight
    vec3 litDay = dayColor * (0.04 + 1.08 * diffuse);
    vec3 R = reflect(-L, pN);
    float spec = pow(max(dot(R, V), 0.0), 36.0) * specMask;
    litDay += vec3(0.45, 0.58, 0.72) * spec * dayFactor * 0.55;

    // Nighttime city lights
    vec3 litNight = nightColor * (1.0 - dayFactor) * 1.15;

    // Subtle atmospheric limb scattering on the sunlit horizon
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
    float sunRim = smoothstep(-0.2, 0.45, sunDot);
    vec3 rimGlow = vec3(0.22, 0.52, 0.92) * fresnel * sunRim * 0.42;

    vec3 color = mix(litNight, litDay, dayFactor) + rimGlow;
    gl_FragColor = vec4(color, 1.0);
  }
`

const ATMOSPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;

  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`

const ATMOSPHERE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSunDirection;

  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDirection);

    float rim = pow(clamp(dot(-N, V), 0.0, 1.0), 3.4);
    float sunFacing = smoothstep(-0.35, 0.5, dot(N, L));
    float alpha = rim * (0.15 + 0.75 * sunFacing);

    gl_FragColor = vec4(0.28, 0.62, 1.0, alpha * 0.65);
  }
`

export function Earth({ simulationTimeRef }: { simulationTimeRef: React.RefObject<number> }) {
  const earthMatRef = useRef<THREE.ShaderMaterial>(null)
  const atmoMatRef = useRef<THREE.ShaderMaterial>(null)
  const lastSunMsRef = useRef<number | null>(null)
  const boundaryGeometry = useMemo(() => createBoundaryGeometry(boundaryFeatures, EARTH_RADIUS * 1.0015), [])

  useEffect(() => () => boundaryGeometry.dispose(), [boundaryGeometry])

  const [dayMap, nightMap, specularMap, normalMap] = useTexture([
    '/textures/earth_day.jpg',
    '/textures/earth_night.png',
    '/textures/earth_specular.jpg',
    '/textures/earth_normal.jpg',
  ])

  const initialSun = useMemo(() => new THREE.Vector3(...getSunDirection()), [])

  const earthUniforms = useMemo(
    () => ({
      uDayMap: { value: dayMap },
      uNightMap: { value: nightMap },
      uSpecularMap: { value: specularMap },
      uNormalMap: { value: normalMap },
      uSunDirection: { value: initialSun.clone() },
    }),
    [dayMap, nightMap, specularMap, normalMap, initialSun],
  )

  const atmoUniforms = useMemo(
    () => ({
      uSunDirection: { value: initialSun.clone() },
    }),
    [initialSun],
  )

  // Keep the terminator synchronized with simulation UTC.
  useFrame(() => {
    const simMs = simulationTimeRef.current
    if (lastSunMsRef.current === simMs) return
    lastSunMsRef.current = simMs

    const [sx, sy, sz] = getSunDirection(new Date(simMs))
    if (earthMatRef.current) {
      earthMatRef.current.uniforms.uSunDirection.value.set(sx, sy, sz)
    }
    if (atmoMatRef.current) {
      atmoMatRef.current.uniforms.uSunDirection.value.set(sx, sy, sz)
    }
  })

  return (
    <group>
      <lineSegments geometry={boundaryGeometry} raycast={() => {}} renderOrder={1}>
        <lineBasicMaterial color="#9bc8e8" transparent opacity={0.42} depthWrite={false} />
      </lineSegments>
      <mesh>
        <sphereGeometry args={[EARTH_RADIUS, 96, 64]} />
        <shaderMaterial
          ref={earthMatRef}
          vertexShader={EARTH_VERTEX_SHADER}
          fragmentShader={EARTH_FRAGMENT_SHADER}
          uniforms={earthUniforms}
        />
      </mesh>

      <mesh>
        <sphereGeometry args={[ATMOSPHERE_RADIUS, 64, 48]} />
        <shaderMaterial
          ref={atmoMatRef}
          vertexShader={ATMOSPHERE_VERTEX_SHADER}
          fragmentShader={ATMOSPHERE_FRAGMENT_SHADER}
          uniforms={atmoUniforms}
          side={THREE.BackSide}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}

