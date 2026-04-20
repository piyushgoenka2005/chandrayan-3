import { Html, Line, OrbitControls, Stars, Sky } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { missionPhases, type SceneMode } from '../models/mission'
import { useMissionStore } from '../store/missionStore'
import {
  EARTH_MOON_DISTANCE_UNITS,
  EARTH_POSITION,
  EARTH_RADIUS_UNITS,
  MOON_POSITION,
  MOON_RADIUS_UNITS,
  SUN_POSITION,
} from '../utils/constants'
import { getLandingTarget } from '../utils/trajectory/missionTrajectory'

const sampleEccentricOrbit = (
  center: [number, number, number],
  semiMajor: number,
  eccentricity: number,
  inclinationRad: number,
  argPeriapsisRad: number,
  sampleCount = 260,
) => {
  const points: [number, number, number][] = []
  for (let i = 0; i <= sampleCount; i += 1) {
    const trueAnomaly = (i / sampleCount) * Math.PI * 2
    const radius = (semiMajor * (1 - eccentricity * eccentricity)) / (1 + eccentricity * Math.cos(trueAnomaly))
    const xp = radius * Math.cos(trueAnomaly)
    const zp = radius * Math.sin(trueAnomaly)

    const xArg = xp * Math.cos(argPeriapsisRad) - zp * Math.sin(argPeriapsisRad)
    const zArg = xp * Math.sin(argPeriapsisRad) + zp * Math.cos(argPeriapsisRad)

    const yInc = zArg * Math.sin(inclinationRad)
    const zInc = zArg * Math.cos(inclinationRad)

    points.push([center[0] + xArg, center[1] + yInc, center[2] + zInc])
  }

  return points
}

const makeEarthTexture = () => {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')

  if (!context) {
    return null
  }

  const gradient = context.createLinearGradient(0, 0, size, size)
  gradient.addColorStop(0, '#0b5edb')
  gradient.addColorStop(0.45, '#0f8de3')
  gradient.addColorStop(1, '#05214e')
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)

  context.globalAlpha = 0.18
  for (let index = 0; index < 260; index += 1) {
    context.fillStyle = index % 3 === 0 ? '#d9f4ff' : index % 3 === 1 ? '#2ea44f' : '#f7fbff'
    const x = Math.random() * size
    const y = Math.random() * size
    context.beginPath()
    context.arc(x, y, 1 + Math.random() * 1.6, 0, Math.PI * 2)
    context.fill()
  }

  return new THREE.CanvasTexture(canvas)
}

const makeEarthCloudTexture = () => {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) return null

  context.fillStyle = 'rgba(0,0,0,0)'
  context.fillRect(0, 0, size, size)

  for (let i = 0; i < 260; i += 1) {
    const x = Math.random() * size
    const y = Math.random() * size
    const radius = 8 + Math.random() * 34
    const alpha = 0.15 + Math.random() * 0.35
    context.fillStyle = `rgba(255, 255, 255, ${alpha})`
    context.beginPath()
    context.arc(x, y, radius, 0, Math.PI * 2)
    context.fill()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  return texture
}

const makeNightLightsTexture = () => {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) return null

  context.fillStyle = '#000000'
  context.fillRect(0, 0, size, size)
  for (let i = 0; i < 520; i += 1) {
    const x = Math.random() * size
    const y = Math.random() * size
    const radius = 0.5 + Math.random() * 2.2
    context.fillStyle = i % 5 === 0 ? 'rgba(255, 203, 102, 0.78)' : 'rgba(255, 163, 72, 0.64)'
    context.beginPath()
    context.arc(x, y, radius, 0, Math.PI * 2)
    context.fill()
  }

  return new THREE.CanvasTexture(canvas)
}

const makeSpaceCubeTexture = () => {
  const faceSize = 512
  const faces: HTMLCanvasElement[] = []

  for (let face = 0; face < 6; face += 1) {
    const canvas = document.createElement('canvas')
    canvas.width = faceSize
    canvas.height = faceSize
    const context = canvas.getContext('2d')
    if (!context) {
      continue
    }

    const gradient = context.createLinearGradient(0, 0, faceSize, faceSize)
    gradient.addColorStop(0, '#02040b')
    gradient.addColorStop(1, '#060b18')
    context.fillStyle = gradient
    context.fillRect(0, 0, faceSize, faceSize)

    for (let i = 0; i < 1800; i += 1) {
      const x = Math.random() * faceSize
      const y = Math.random() * faceSize
      const radius = Math.random() < 0.95 ? Math.random() * 1.2 : 1.8 + Math.random() * 1.8
      const alpha = Math.random() < 0.9 ? 0.22 + Math.random() * 0.4 : 0.65 + Math.random() * 0.35
      context.fillStyle = `rgba(${220 + Math.floor(Math.random() * 35)}, ${220 + Math.floor(Math.random() * 35)}, ${255}, ${alpha})`
      context.beginPath()
      context.arc(x, y, radius, 0, Math.PI * 2)
      context.fill()
    }

    faces.push(canvas)
  }

  const texture = new THREE.CubeTexture(faces as unknown as HTMLImageElement[])
  texture.needsUpdate = true
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

const makeMoonTexture = () => {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')

  if (!context) {
    return null
  }

  const gradient = context.createRadialGradient(size * 0.35, size * 0.35, 20, size * 0.5, size * 0.5, size * 0.7)
  gradient.addColorStop(0, '#c7ccd4')
  gradient.addColorStop(1, '#7e8794')
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)

  context.globalAlpha = 0.95
  for (let index = 0; index < 120; index += 1) {
    const x = Math.random() * size
    const y = Math.random() * size
    const radius = 3 + Math.random() * 18
    const shade = 110 + Math.floor(Math.random() * 70)
    context.fillStyle = `rgba(${shade}, ${shade}, ${shade + 10}, 0.55)`
    context.beginPath()
    context.arc(x, y, radius, 0, Math.PI * 2)
    context.fill()
  }

  context.globalAlpha = 0.4
  context.strokeStyle = '#edf2f7'
  for (let index = 0; index < 48; index += 1) {
    const x = Math.random() * size
    const y = Math.random() * size
    context.beginPath()
    context.moveTo(x, y)
    context.lineTo(x + 10 + Math.random() * 24, y + 2 + Math.random() * 10)
    context.stroke()
  }

  return new THREE.CanvasTexture(canvas)
}

const createRoughnessMap = () => {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')

  if (!context) return null

  context.fillStyle = '#808080'
  context.fillRect(0, 0, size, size)

  for (let i = 0; i < 300; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const radius = Math.random() * 8
    const value = 100 + Math.random() * 80
    context.fillStyle = `rgb(${value}, ${value}, ${value})`
    context.beginPath()
    context.arc(x, y, radius, 0, Math.PI * 2)
    context.fill()
  }

  return new THREE.CanvasTexture(canvas)
}

const makeLabelTexture = (text: string) => {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 1024
  const context = canvas.getContext('2d')
  if (!context) {
    return null
  }

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#0d1117'
  context.font = 'bold 120px Arial'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.translate(canvas.width / 2, canvas.height / 2)
  context.rotate(-Math.PI / 2)
  context.fillText(text, 0, 0)

  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 8
  return texture
}

const makeParticleSprite = (innerColor: string, outerColor: string) => {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (!context) {
    return null
  }

  const gradient = context.createRadialGradient(64, 64, 4, 64, 64, 64)
  gradient.addColorStop(0, innerColor)
  gradient.addColorStop(0.35, innerColor)
  gradient.addColorStop(1, outerColor)
  context.fillStyle = gradient
  context.fillRect(0, 0, 128, 128)

  return new THREE.CanvasTexture(canvas)
}

const makeLeafTexture = () => {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')

  if (!context) {
    return null
  }

  const gradient = context.createRadialGradient(size * 0.45, size * 0.35, 8, size * 0.5, size * 0.5, size * 0.52)
  gradient.addColorStop(0, '#315f2f')
  gradient.addColorStop(0.45, '#17351a')
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)

  context.strokeStyle = 'rgba(171, 219, 143, 0.42)'
  context.lineWidth = 3
  context.beginPath()
  context.moveTo(size * 0.5, size * 0.12)
  context.lineTo(size * 0.5, size * 0.9)
  context.stroke()

  context.fillStyle = '#244d23'
  for (let index = 0; index < 12; index += 1) {
    const y = 28 + index * 17
    context.beginPath()
    context.ellipse(size * 0.5 - 24, y, 42 - index * 1.3, 10, -0.55, 0, Math.PI * 2)
    context.fill()
    context.beginPath()
    context.ellipse(size * 0.5 + 24, y, 42 - index * 1.3, 10, 0.55, 0, Math.PI * 2)
    context.fill()
  }

  return new THREE.CanvasTexture(canvas)
}

const makeCloudTexture = () => {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')

  if (!context) {
    return null
  }

  const gradient = context.createRadialGradient(size * 0.45, size * 0.45, 8, size * 0.5, size * 0.5, size * 0.5)
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
  gradient.addColorStop(0.35, 'rgba(245, 246, 250, 0.82)')
  gradient.addColorStop(0.7, 'rgba(160, 168, 184, 0.38)')
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)

  for (let index = 0; index < 24; index += 1) {
    const x = size * (0.2 + Math.random() * 0.6)
    const y = size * (0.18 + Math.random() * 0.55)
    const radius = 32 + Math.random() * 58
    const alpha = 0.12 + Math.random() * 0.12
    context.fillStyle = `rgba(${index % 3 === 0 ? 255 : 235}, ${index % 2 === 0 ? 245 : 248}, ${index % 5 === 0 ? 255 : 250}, ${alpha})`
    context.beginPath()
    context.arc(x, y, radius, 0, Math.PI * 2)
    context.fill()
  }

  return new THREE.CanvasTexture(canvas)
}

const makeVerticalLabelTexture = (lines: string[]) => {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 1024
  const context = canvas.getContext('2d')

  if (!context) {
    return null
  }

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#10151d'
  context.font = 'bold 108px Arial'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.translate(canvas.width / 2, canvas.height / 2)
  context.rotate(-Math.PI / 2)

  const spacing = 150
  const totalHeight = spacing * (lines.length - 1)
  lines.forEach((line, index) => {
    context.fillText(line, 0, -totalHeight / 2 + index * spacing)
  })

  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 8
  return texture
}

const makeFairingMarkTexture = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 1024
  const context = canvas.getContext('2d')

  if (!context) {
    return null
  }

  context.fillStyle = '#f6f7f8'
  context.fillRect(0, 0, canvas.width, canvas.height)

  context.fillStyle = '#ff9933'
  context.fillRect(170, 160, 170, 90)
  context.fillStyle = '#ffffff'
  context.fillRect(170, 250, 170, 90)
  context.fillStyle = '#138808'
  context.fillRect(170, 340, 170, 90)
  context.strokeStyle = '#1b3f91'
  context.lineWidth = 10
  context.beginPath()
  context.arc(255, 295, 28, 0, Math.PI * 2)
  context.stroke()

  context.fillStyle = '#11161f'
  context.font = 'bold 72px Arial'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.translate(395, 512)
  context.rotate(-Math.PI / 2)
  context.fillText('चन्द्रयान-३', 0, 0)

  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 8
  return texture
}

const makeIndiaFlagTexture = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 240
  canvas.height = 150
  const context = canvas.getContext('2d')
  if (!context) return null

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#ff9933'
  context.fillRect(0, 0, canvas.width, 50)
  context.fillStyle = '#138808'
  context.fillRect(0, 100, canvas.width, 50)

  context.strokeStyle = '#1b3f91'
  context.lineWidth = 5
  context.beginPath()
  context.arc(canvas.width / 2, canvas.height / 2, 18, 0, Math.PI * 2)
  context.stroke()

  return new THREE.CanvasTexture(canvas)
}

const makeIsroTexture = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 300
  canvas.height = 150
  const context = canvas.getContext('2d')
  if (!context) return null

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#0b2f8f'
  context.font = 'bold 72px Arial'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText('ISRO', canvas.width / 2, canvas.height / 2)

  return new THREE.CanvasTexture(canvas)
}

const createFilmGrainShader = () => ({
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    intensity: { value: 0.09 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float time;
    uniform float intensity;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main() {
      vec4 color = texture2D(tDiffuse, vUv);
      float grain = hash(vUv * (time * 120.0 + 7.0)) - 0.5;
      color.rgb += grain * intensity;
      gl_FragColor = color;
    }
  `,
})

const StormCloudBackdrop = () => {
  const cloudTexture = useMemo(() => makeCloudTexture(), [])

  return (
    <group position={[0, 9.2, -8.5]}>
      {Array.from({ length: 14 }).map((_, index) => {
        const band = index % 3
        const x = -8.5 + (index % 7) * 2.8 + (band - 1) * 0.5
        const y = 1.6 + Math.floor(index / 7) * 1.2 + band * 0.2
        const z = -2.8 + (index % 3) * 0.55
        const scale = 2.1 + (index % 4) * 0.3
        const opacity = 0.08 + (index % 3) * 0.04

        return (
          <mesh key={index} position={[x, y, z]} scale={scale} rotation={[0, 0, (index % 2) * 0.2 - 0.1]}>
            <planeGeometry args={[2.4, 1.5]} />
            <meshBasicMaterial map={cloudTexture ?? undefined} color={band === 0 ? '#788296' : band === 1 ? '#5d677a' : '#4a5262'} transparent opacity={opacity} depthWrite={false} />
          </mesh>
        )
      })}
    </group>
  )
}

const ForegroundFoliage = () => {
  const leafTexture = useMemo(() => makeLeafTexture(), [])

  return (
    <group position={[-3.2, 0.02, 2.0]} rotation={[0, 0.18, 0]}>
      {Array.from({ length: 10 }).map((_, index) => {
        const row = Math.floor(index / 5)
        const column = index % 5
        return (
          <group key={index} position={[column * 0.18, row * 0.11, 0]} rotation={[0, (column - 2) * 0.16, (row - 1) * 0.06]} scale={1.05 + row * 0.12}>
            <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.015, 0.02, 0.16, 8]} />
              <meshStandardMaterial color='#2b1c11' roughness={1} />
            </mesh>
            <mesh position={[0, 0.18, 0.02]} rotation={[0.12, 0, 0]}>
              <planeGeometry args={[0.34, 0.58]} />
              <meshBasicMaterial map={leafTexture ?? undefined} transparent alphaTest={0.22} color='#163c1e' side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.28, -0.02]} rotation={[-0.08, 0.18, -0.2]}>
              <planeGeometry args={[0.3, 0.46]} />
              <meshBasicMaterial map={leafTexture ?? undefined} transparent alphaTest={0.22} color='#0f2815' side={THREE.DoubleSide} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

const LatticeTower = ({ x, z, height }: { x: number; z: number; height: number }) => {
  const braceRef = useRef<THREE.InstancedMesh>(null)
  const levelCount = 18
  const bracePerLevel = 4
  const braceCount = levelCount * bracePerLevel
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useEffect(() => {
    if (!braceRef.current) {
      return
    }

    let pointer = 0
    for (let level = 0; level < levelCount; level += 1) {
      const y = -height / 2 + (level + 0.45) * (height / levelCount)
      const scale = 1 - level * 0.015
      const offset = 0.09 * scale

      const braces: Array<{ px: number; pz: number; rot: number }> = [
        { px: 0, pz: offset, rot: Math.PI / 4 },
        { px: 0, pz: -offset, rot: -Math.PI / 4 },
        { px: offset, pz: 0, rot: Math.PI / 4 },
        { px: -offset, pz: 0, rot: -Math.PI / 4 },
      ]

      braces.forEach((brace) => {
        dummy.position.set(brace.px, y, brace.pz)
        dummy.rotation.set(0, brace.pz === 0 ? Math.PI / 2 : 0, brace.rot)
        dummy.scale.set(1.05 * scale, 1, 1)
        dummy.updateMatrix()
        braceRef.current?.setMatrixAt(pointer, dummy.matrix)
        pointer += 1
      })
    }

    braceRef.current.instanceMatrix.needsUpdate = true
  }, [braceCount, dummy, height, levelCount])

  return (
    <group position={[x, height / 2, z]}>
      {[
        [0.09, 0.09],
        [0.09, -0.09],
        [-0.09, 0.09],
        [-0.09, -0.09],
      ].map(([tx, tz], index) => (
        <mesh key={index} position={[tx, 0, tz]} castShadow receiveShadow>
          <boxGeometry args={[0.03, height, 0.03]} />
          <meshPhysicalMaterial color='#c98552' roughness={0.58} metalness={0.32} clearcoat={0.08} clearcoatRoughness={0.6} reflectivity={0.65} />
        </mesh>
      ))}

      <instancedMesh ref={braceRef} args={[undefined, undefined, braceCount]} castShadow>
        <boxGeometry args={[0.15, 0.012, 0.012]} />
        <meshPhysicalMaterial color='#d09862' roughness={0.54} metalness={0.28} clearcoat={0.06} clearcoatRoughness={0.65} reflectivity={0.6} />
      </instancedMesh>

      {Array.from({ length: 6 }).map((_, index) => (
        <mesh key={`ring-${index}`} position={[0, -height / 2 + (index + 1) * (height / 7), 0]} castShadow>
          <torusGeometry args={[0.12 - index * 0.008, 0.006, 10, 24]} />
          <meshPhysicalMaterial color='#e8ecf4' roughness={0.48} metalness={0.22} />
        </mesh>
      ))}
    </group>
  )
}

const LaunchPadComplex = () => {
  const roughnessMap = useMemo(() => createRoughnessMap(), [])
  const groundTexture = useMemo(() => createRoughnessMap(), [])

  return (
    <group position={[0, 0, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color='#1f232b' roughness={1} metalness={0.04} map={groundTexture ?? undefined} />
      </mesh>

      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.22, 64]} />
        <meshStandardMaterial color='#171b22' roughness={1} metalness={0.02} />
      </mesh>

      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[0.82, 56]} />
        <meshStandardMaterial color='#0d1017' roughness={1} metalness={0.01} />
      </mesh>

      <mesh position={[0, 0.012, -0.02]} receiveShadow>
        <boxGeometry args={[5.8, 0.24, 4.0]} />
        <meshStandardMaterial color='#4b4f59' roughness={0.95} metalness={0.05} map={roughnessMap ?? undefined} />
      </mesh>

      <mesh position={[0, 0.03, -0.02]} receiveShadow>
        <boxGeometry args={[2.2, 0.11, 1.7]} />
        <meshStandardMaterial color='#151820' roughness={1} metalness={0.03} />
      </mesh>

      <mesh position={[0, 0.017, -0.02]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[0.58, 1.08, 64]} />
        <meshStandardMaterial color='#090b0f' roughness={1} metalness={0.01} />
      </mesh>

      <mesh position={[0, 0.58, -0.02]} castShadow>
        <cylinderGeometry args={[0.16, 0.2, 1.0, 20]} />
        <meshStandardMaterial color='#d6a03b' roughness={0.88} metalness={0.2} />
      </mesh>

      <mesh position={[0, 0.98, -0.02]} castShadow>
        <boxGeometry args={[0.6, 0.08, 0.6]} />
        <meshStandardMaterial color='#c58e22' roughness={0.9} metalness={0.16} />
      </mesh>

      <mesh position={[0, 1.28, -0.02]} castShadow>
        <boxGeometry args={[0.9, 0.08, 0.6]} />
        <meshStandardMaterial color='#c58e22' roughness={0.9} metalness={0.16} />
      </mesh>

      <mesh position={[0.78, 0.76, -0.02]} castShadow rotation={[0, 0, 0.02]}>
        <boxGeometry args={[1.35, 0.08, 0.22]} />
        <meshStandardMaterial color='#d0a129' roughness={0.82} metalness={0.22} />
      </mesh>
      <mesh position={[-0.78, 0.76, -0.02]} castShadow rotation={[0, 0, -0.02]}>
        <boxGeometry args={[1.35, 0.08, 0.22]} />
        <meshStandardMaterial color='#d0a129' roughness={0.82} metalness={0.22} />
      </mesh>

      <LatticeTower x={-2.55} z={0.5} height={5.85} />
      <LatticeTower x={2.55} z={0.5} height={5.85} />

      <mesh position={[-0.98, 1.2, 0.72]} castShadow>
        <boxGeometry args={[1.0, 0.08, 0.18]} />
        <meshStandardMaterial color='#7c6b3e' roughness={0.94} metalness={0.08} />
      </mesh>
      <mesh position={[0.94, 1.22, 0.64]} castShadow>
        <boxGeometry args={[1.05, 0.08, 0.18]} />
        <meshStandardMaterial color='#7c6b3e' roughness={0.94} metalness={0.08} />
      </mesh>

      <StormCloudBackdrop />
      <ForegroundFoliage />
    </group>
  )
}

const Lvm3Rocket = ({ lift, tilt }: { lift: number; tilt: number }) => {
  const isroTex = useMemo(() => makeVerticalLabelTexture(['ISRO', 'इसरो']), [])
  const indiaTex = useMemo(() => makeVerticalLabelTexture(['INDIA', 'भारत']), [])
  const lvmTex = useMemo(() => makeLabelTexture('LVM3 M4'), [])
  const fairingMarkTex = useMemo(() => makeFairingMarkTexture(), [])
  const roughnessMap = useMemo(() => createRoughnessMap(), [])

  return (
    <group position={[0, 0.95 + lift, 0]} rotation={[0, 0, tilt]}>
      {/* L110 Core Stage */}
      <mesh castShadow>
        <cylinderGeometry args={[0.12, 0.14, 2.25, 28]} />
        <meshPhysicalMaterial color='#e8edf4' roughness={0.42} metalness={0.28} map={roughnessMap ?? undefined} clearcoat={0.15} clearcoatRoughness={0.4} reflectivity={0.8} />
      </mesh>

      <mesh position={[0, 0.0, 0]} castShadow>
        <cylinderGeometry args={[0.145, 0.15, 0.2, 28]} />
        <meshPhysicalMaterial color='#f0f3f8' roughness={0.3} metalness={0.22} map={roughnessMap ?? undefined} clearcoat={0.15} clearcoatRoughness={0.45} />
      </mesh>

      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.132, 0.132, 0.16, 28]} />
        <meshPhysicalMaterial color='#dfe5ee' roughness={0.35} metalness={0.2} />
      </mesh>

      {/* C25 Payload Fairing */}
      <mesh position={[0, 1.34, 0]} castShadow>
        <coneGeometry args={[0.13, 0.44, 28]} />
        <meshPhysicalMaterial color='#f1f4f8' roughness={0.25} metalness={0.15} clearcoat={0.2} clearcoatRoughness={0.45} reflectivity={0.75} />
      </mesh>

      <mesh position={[0, 1.06, 0]} castShadow>
        <cylinderGeometry args={[0.133, 0.137, 0.22, 28]} />
        <meshPhysicalMaterial color='#e7ebf0' roughness={0.38} metalness={0.18} />
      </mesh>

      <mesh position={[0, 1.17, 0]} castShadow>
        <cylinderGeometry args={[0.128, 0.13, 0.08, 28]} />
        <meshPhysicalMaterial color='#1b1f28' roughness={0.9} metalness={0.34} />
      </mesh>

      <mesh position={[0, 1.42, 0]} castShadow>
        <coneGeometry args={[0.12, 0.22, 28]} />
        <meshPhysicalMaterial color='#f6f8fb' roughness={0.22} metalness={0.12} />
      </mesh>

      <mesh position={[0, 1.25, 0.105]}>
        <planeGeometry args={[0.26, 0.72]} />
        <meshBasicMaterial map={fairingMarkTex ?? undefined} transparent side={THREE.DoubleSide} />
      </mesh>

      {/* S200 Left Booster */}
      <mesh position={[0.27, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.115, 1.95, 20]} />
        <meshPhysicalMaterial color='#f4f7fa' roughness={0.38} metalness={0.22} map={roughnessMap ?? undefined} clearcoat={0.12} clearcoatRoughness={0.5} reflectivity={0.72} />
      </mesh>
      {/* S200 Right Booster */}
      <mesh position={[-0.27, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.115, 1.95, 20]} />
        <meshPhysicalMaterial color='#f4f7fa' roughness={0.38} metalness={0.22} map={roughnessMap ?? undefined} clearcoat={0.12} clearcoatRoughness={0.5} reflectivity={0.72} />
      </mesh>

      {/* S200 Black Separation Bands */}
      <mesh position={[0.27, 1.28, 0]} castShadow>
        <torusGeometry args={[0.095, 0.012, 10, 20]} />
        <meshPhysicalMaterial color='#0a0e12' roughness={0.8} metalness={0.35} />
      </mesh>
      <mesh position={[-0.27, 1.28, 0]} castShadow>
        <torusGeometry args={[0.095, 0.012, 10, 20]} />
        <meshPhysicalMaterial color='#0a0e12' roughness={0.8} metalness={0.35} />
      </mesh>

      <mesh position={[0.27, 0.72, 0.11]}>
        <planeGeometry args={[0.14, 0.6]} />
        <meshBasicMaterial map={indiaTex ?? undefined} transparent side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-0.27, 0.72, 0.11]}>
        <planeGeometry args={[0.14, 0.6]} />
        <meshBasicMaterial map={isroTex ?? undefined} transparent side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.82, 0.145]}>
        <planeGeometry args={[0.17, 0.64]} />
        <meshBasicMaterial map={lvmTex ?? undefined} transparent side={THREE.DoubleSide} />
      </mesh>

      <mesh position={[0.27, -0.5, 0]} castShadow>
        <torusGeometry args={[0.095, 0.012, 10, 20]} />
        <meshPhysicalMaterial color='#0a0e12' roughness={0.8} metalness={0.35} />
      </mesh>
      <mesh position={[-0.27, -0.5, 0]} castShadow>
        <torusGeometry args={[0.095, 0.012, 10, 20]} />
        <meshPhysicalMaterial color='#0a0e12' roughness={0.8} metalness={0.35} />
      </mesh>

      <mesh position={[0.275, 0.26, 0.102]}>
        <planeGeometry args={[0.15, 0.62]} />
        <meshStandardMaterial map={indiaTex ?? undefined} transparent />
      </mesh>
      <mesh position={[-0.275, 0.26, 0.102]}>
        <planeGeometry args={[0.15, 0.62]} />
        <meshStandardMaterial map={isroTex ?? undefined} transparent />
      </mesh>
      <mesh position={[0, 0.65, 0.15]}>
        <planeGeometry args={[0.17, 0.66]} />
        <meshStandardMaterial map={lvmTex ?? undefined} transparent />
      </mesh>

      <mesh position={[0, -1.2, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.11, 0.28, 24]} />
        <meshPhysicalMaterial color='#1a1f28' roughness={0.95} metalness={0.4} />
      </mesh>

      <mesh position={[0, -1.06, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.16, 0.14, 24]} />
        <meshPhysicalMaterial color='#232833' roughness={0.85} metalness={0.28} />
      </mesh>

      <mesh position={[0.0, 0.26, 0.31]}>
        <cylinderGeometry args={[0.013, 0.013, 0.36, 10]} />
        <meshStandardMaterial color='#282c35' metalness={0.5} roughness={0.34} />
      </mesh>
      <mesh position={[0.0, 0.56, 0.31]}>
        <cylinderGeometry args={[0.013, 0.013, 0.34, 10]} />
        <meshStandardMaterial color='#282c35' metalness={0.5} roughness={0.34} />
      </mesh>

      <mesh position={[-0.48, 0.68, 0.2]} rotation={[0, 0, 0.18]}>
        <boxGeometry args={[0.38, 0.036, 0.08]} />
        <meshStandardMaterial color='#3b3f49' roughness={0.82} metalness={0.18} />
      </mesh>
      <mesh position={[0.48, 0.72, 0.2]} rotation={[0, 0, -0.15]}>
        <boxGeometry args={[0.38, 0.036, 0.08]} />
        <meshStandardMaterial color='#3b3f49' roughness={0.82} metalness={0.18} />
      </mesh>
    </group>
  )
}

const ExhaustParticles = ({ origin, active, intensity }: { origin: THREE.Vector3; active: boolean; intensity: number }) => {
  const fireCount = 700
  const smokeCount = 900
  const debrisCount = 180

  const fireTexture = useMemo(() => makeParticleSprite('rgba(255,255,255,1)', 'rgba(255,140,0,0)'), [])
  const smokeTexture = useMemo(() => makeParticleSprite('rgba(255,190,120,0.7)', 'rgba(110,116,128,0)'), [])
  const debrisTexture = useMemo(() => makeParticleSprite('rgba(255,255,255,0.9)', 'rgba(255,180,80,0)'), [])

  const fireGeom = useMemo(() => new THREE.BufferGeometry(), [])
  const smokeGeom = useMemo(() => new THREE.BufferGeometry(), [])
  const debrisGeom = useMemo(() => new THREE.BufferGeometry(), [])

  const firePos = useMemo(() => new Float32Array(fireCount * 3), [fireCount])
  const smokePos = useMemo(() => new Float32Array(smokeCount * 3), [smokeCount])
  const debrisPos = useMemo(() => new Float32Array(debrisCount * 3), [debrisCount])

  const fireVel = useMemo(() => new Float32Array(fireCount * 3), [fireCount])
  const smokeVel = useMemo(() => new Float32Array(smokeCount * 3), [smokeCount])
  const debrisVel = useMemo(() => new Float32Array(debrisCount * 3), [debrisCount])

  const fireAge = useMemo(() => new Float32Array(fireCount), [fireCount])
  const smokeAge = useMemo(() => new Float32Array(smokeCount), [smokeCount])
  const debrisAge = useMemo(() => new Float32Array(debrisCount), [debrisCount])

  const fireLife = useMemo(() => new Float32Array(fireCount), [fireCount])
  const smokeLife = useMemo(() => new Float32Array(smokeCount), [smokeCount])
  const debrisLife = useMemo(() => new Float32Array(debrisCount), [debrisCount])

  const resetFire = (index: number) => {
    const base = index * 3
    firePos[base + 0] = origin.x + (Math.random() - 0.5) * 0.1
    firePos[base + 1] = origin.y - 0.1
    firePos[base + 2] = origin.z + (Math.random() - 0.5) * 0.1
    fireVel[base + 0] = (Math.random() - 0.5) * 0.45
    fireVel[base + 1] = -2.8 - Math.random() * 2.6
    fireVel[base + 2] = (Math.random() - 0.5) * 0.45
    fireAge[index] = 0
    fireLife[index] = 0.24 + Math.random() * 0.45
  }

  const resetSmoke = (index: number) => {
    const base = index * 3
    smokePos[base + 0] = origin.x + (Math.random() - 0.5) * 0.35
    smokePos[base + 1] = origin.y - 0.06
    smokePos[base + 2] = origin.z + (Math.random() - 0.5) * 0.35
    smokeVel[base + 0] = (Math.random() - 0.5) * 0.55
    smokeVel[base + 1] = -0.6 - Math.random() * 0.95
    smokeVel[base + 2] = (Math.random() - 0.5) * 0.55
    smokeAge[index] = 0
    smokeLife[index] = 0.8 + Math.random() * 1.8
  }

  const resetDebris = (index: number) => {
    const base = index * 3
    debrisPos[base + 0] = origin.x + (Math.random() - 0.5) * 0.16
    debrisPos[base + 1] = origin.y - 0.08
    debrisPos[base + 2] = origin.z + (Math.random() - 0.5) * 0.16
    debrisVel[base + 0] = (Math.random() - 0.5) * 1.9
    debrisVel[base + 1] = -0.8 - Math.random() * 1.5
    debrisVel[base + 2] = (Math.random() - 0.5) * 1.9
    debrisAge[index] = 0
    debrisLife[index] = 0.24 + Math.random() * 0.36
  }

  useEffect(() => {
    fireGeom.setAttribute('position', new THREE.BufferAttribute(firePos, 3))
    smokeGeom.setAttribute('position', new THREE.BufferAttribute(smokePos, 3))
    debrisGeom.setAttribute('position', new THREE.BufferAttribute(debrisPos, 3))

    for (let index = 0; index < fireCount; index += 1) resetFire(index)
    for (let index = 0; index < smokeCount; index += 1) resetSmoke(index)
    for (let index = 0; index < debrisCount; index += 1) resetDebris(index)
  }, [debrisCount, debrisGeom, debrisPos, fireCount, fireGeom, firePos, smokeCount, smokeGeom, smokePos])

  useFrame((_, delta) => {
    const fireAttr = fireGeom.getAttribute('position') as THREE.BufferAttribute
    const smokeAttr = smokeGeom.getAttribute('position') as THREE.BufferAttribute
    const debrisAttr = debrisGeom.getAttribute('position') as THREE.BufferAttribute

    for (let index = 0; index < fireCount; index += 1) {
      const base = index * 3
      fireAge[index] += delta
      if (fireAge[index] >= fireLife[index] || (!active && fireAge[index] > 0.08)) {
        resetFire(index)
      }
      firePos[base + 0] += fireVel[base + 0] * delta
      firePos[base + 1] += fireVel[base + 1] * delta * (1 + intensity)
      firePos[base + 2] += fireVel[base + 2] * delta
    }

    for (let index = 0; index < smokeCount; index += 1) {
      const base = index * 3
      smokeAge[index] += delta
      if (smokeAge[index] >= smokeLife[index] || (!active && smokeAge[index] > 0.14)) {
        resetSmoke(index)
      }

      smokeVel[base + 0] *= 0.995
      smokeVel[base + 2] *= 0.995
      smokeVel[base + 1] += 0.2 * delta

      smokePos[base + 0] += smokeVel[base + 0] * delta
      smokePos[base + 1] += smokeVel[base + 1] * delta
      smokePos[base + 2] += smokeVel[base + 2] * delta
    }

    for (let index = 0; index < debrisCount; index += 1) {
      const base = index * 3
      debrisAge[index] += delta
      if (debrisAge[index] >= debrisLife[index] || (!active && debrisAge[index] > 0.08)) {
        resetDebris(index)
      }

      debrisVel[base + 1] -= 1.3 * delta
      debrisPos[base + 0] += debrisVel[base + 0] * delta
      debrisPos[base + 1] += debrisVel[base + 1] * delta
      debrisPos[base + 2] += debrisVel[base + 2] * delta
    }

    fireAttr.needsUpdate = true
    smokeAttr.needsUpdate = true
    debrisAttr.needsUpdate = true
  })

  return (
    <>
      <points geometry={fireGeom} frustumCulled={false}>
        <pointsMaterial
          map={fireTexture ?? undefined}
          color='#ffbe4d'
          size={0.13}
          sizeAttenuation
          transparent
          opacity={0.48}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <points geometry={smokeGeom} frustumCulled={false}>
        <pointsMaterial
          map={smokeTexture ?? undefined}
          color='#9ea8b4'
          size={0.34}
          sizeAttenuation
          transparent
          opacity={0.24}
          depthWrite={false}
        />
      </points>

      <points geometry={debrisGeom} frustumCulled={false}>
        <pointsMaterial
          map={debrisTexture ?? undefined}
          color='#ffd79b'
          size={0.05}
          sizeAttenuation
          transparent
          opacity={0.42}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </>
  )
}

const EarthLaunchScene = () => {
  const camera = useThree((state) => state.camera)
  const renderer = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const size = useThree((state) => state.size)
  const currentPhaseId = useMissionStore((state) => state.currentPhaseId)
  const phaseElapsedSec = useMissionStore((state) => state.phaseElapsedSec)
  const cameraMode = useMissionStore((state) => state.cameraMode)

  const composerRef = useRef<EffectComposer | null>(null)
  const filmGrainPassRef = useRef<ShaderPass | null>(null)
  const controlsRef = useRef<THREE.EventDispatcher | null>(null)

  const ignitionDelay = 2.5
  const ignitionT = Math.max(0, phaseElapsedSec - ignitionDelay)
  const ascentProgress = THREE.MathUtils.clamp(ignitionT / 18, 0, 1)
  const lift = Math.pow(ascentProgress, 1.12) * 2.75
  const tilt = ascentProgress * 0.09
  const active = currentPhaseId === 0

  const cameraBase = useRef(new THREE.Vector3(0.08, 1.28, 4.9))

  const leftFlameLight = useRef<THREE.PointLight>(null)
  const rightFlameLight = useRef<THREE.PointLight>(null)
  const coreFlameLight = useRef<THREE.PointLight>(null)
  const engineCore2Light = useRef<THREE.PointLight>(null)
  const ambientEngineLight = useRef<THREE.PointLight>(null)

  useEffect(() => {
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.5
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    ;(renderer as THREE.WebGLRenderer & { outputColorSpace?: string }).outputColorSpace = THREE.SRGBColorSpace

    gsap.to(camera.position, {
      duration: 1.3,
      x: cameraBase.current.x,
      y: cameraBase.current.y,
      z: cameraBase.current.z,
      ease: 'power2.out',
    })

    gsap.to(camera, {
      duration: 1.1,
      fov: 45,
      ease: 'power1.out',
      onUpdate: () => camera.updateProjectionMatrix(),
    })
  }, [camera, renderer])

  useEffect(() => {
    const composer = new EffectComposer(renderer)
    composer.setSize(size.width, size.height)
    composer.setPixelRatio(renderer.getPixelRatio())
    composer.addPass(new RenderPass(scene, camera))

    const bloomPass = new UnrealBloomPass(new THREE.Vector2(size.width, size.height), 0.28, 0.14, 1.35)
    composer.addPass(bloomPass)

    const grainPass = new ShaderPass(createFilmGrainShader())
    composer.addPass(grainPass)

    composerRef.current = composer
    filmGrainPassRef.current = grainPass

    return () => {
      grainPass.material.dispose()
      bloomPass.dispose()
      composer.dispose()
      composerRef.current = null
      filmGrainPassRef.current = null
    }
  }, [camera, renderer, scene, size.height, size.width])

  useFrame((_, delta) => {
    if (filmGrainPassRef.current) {
      filmGrainPassRef.current.uniforms.time.value += delta
    }

    if (cameraMode !== 'free') {
      const time = performance.now() * 0.001
      const noise = Math.sin(time * 73.0) * Math.sin(time * 11.0) * 0.5 + Math.sin(time * 29.0) * 0.5
      const shake = active ? 0.012 + ascentProgress * 0.065 : 0.0035
      camera.position.set(
        cameraBase.current.x + Math.sin(time * 21.0) * shake + noise * 0.01,
        cameraBase.current.y + Math.cos(time * 17.0) * shake * 0.75 + Math.sin(time * 47.0) * shake * 0.2,
        cameraBase.current.z + Math.sin(time * 13.0) * shake * 0.18,
      )
      camera.lookAt(0, 1.18 + lift * 0.72, 0)
    }

    const now = performance.now() * 0.001
    const rawFlicker = 1 + Math.sin(now * 36) * 0.28 + Math.sin(now * 13.5) * 0.24 + (Math.random() - 0.5) * 0.36
    const flicker = THREE.MathUtils.clamp(rawFlicker, 0.72, 1.26)
    if (leftFlameLight.current) leftFlameLight.current.intensity = active ? 6.8 * flicker : 1.6
    if (rightFlameLight.current) rightFlameLight.current.intensity = active ? 6.4 * flicker : 1.5
    if (coreFlameLight.current) coreFlameLight.current.intensity = active ? 8.8 * flicker : 2.0
    if (engineCore2Light.current) engineCore2Light.current.intensity = active ? 7.4 * flicker * 0.95 : 1.5
    if (ambientEngineLight.current) ambientEngineLight.current.intensity = active ? 2.9 * flicker * 0.7 : 0.6

    if (composerRef.current) {
      composerRef.current.render()
    }
  }, 1)

  const nozzleOrigin = new THREE.Vector3(0, 0.16 + lift, 0)

  return (
    <>
      <ambientLight intensity={0.2} />
      <directionalLight
        position={[6.2, 7.9, 4.1]}
        intensity={0.95}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={50}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
      />
      <hemisphereLight color='#87ceeb' groundColor='#8b6914' intensity={0.16} />

      <Sky sunPosition={[-3, -1, -6]} turbidity={11.5} rayleigh={0.65} mieCoefficient={0.006} mieDirectionalG={0.84} />

      <LaunchPadComplex />
      <Lvm3Rocket lift={lift} tilt={tilt} />
      <ExhaustParticles origin={nozzleOrigin} active={active} intensity={ascentProgress} />

      <pointLight ref={coreFlameLight} position={[0, 0.08 + lift, 0]} color='#ffffff' distance={5.2} intensity={2.0} />
      <pointLight ref={leftFlameLight} position={[-0.16, 0.09 + lift, 0.03]} color='#ffcc00' distance={5.8} intensity={1.8} castShadow />
      <pointLight ref={rightFlameLight} position={[0.16, 0.09 + lift, 0.03]} color='#ff6600' distance={5.8} intensity={1.8} castShadow />
      <pointLight ref={engineCore2Light} position={[0, 0.05 + lift, -0.08]} color='#ffaa33' distance={6.2} intensity={1.6} castShadow />
      <pointLight ref={ambientEngineLight} position={[0, 0.3 + lift, 0.2]} color='#ff6633' distance={7.2} intensity={0.6} />

      <group position={[-2.2, 0, -0.5]}>
        {Array.from({ length: 8 }).map((_, index) => (
          <mesh key={index} position={[Math.random() * 0.7, 0.06 + Math.random() * 0.12, Math.random() * 0.8]} rotation={[0, Math.random(), 0]}>
            <planeGeometry args={[0.2, 0.38]} />
            <meshPhysicalMaterial color='#1e4123' transparent opacity={0.85} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>

      <OrbitControls
        ref={controlsRef as never}
        enabled={cameraMode === 'free'}
        enablePan={false}
        enableZoom
        maxPolarAngle={Math.PI / 2 - 0.05}
        minPolarAngle={0.1}
        target={[0, 1.1, 0]}
      />
    </>
  )
}

const OrbitThrustPlume = ({ active, intensity }: { active: boolean; intensity: number }) => {
  const count = 260
  const geometry = useMemo(() => new THREE.BufferGeometry(), [])
  const texture = useMemo(() => makeParticleSprite('rgba(255,255,255,1)', 'rgba(120,190,255,0)'), [])
  const positions = useMemo(() => new Float32Array(count * 3), [count])
  const velocities = useMemo(() => new Float32Array(count * 3), [count])
  const life = useMemo(() => new Float32Array(count), [count])

  const reset = (index: number) => {
    const base = index * 3
    positions[base + 0] = (Math.random() - 0.5) * 0.018
    positions[base + 1] = -0.035
    positions[base + 2] = (Math.random() - 0.5) * 0.018
    velocities[base + 0] = (Math.random() - 0.5) * 0.03
    velocities[base + 1] = -0.55 - Math.random() * 0.6
    velocities[base + 2] = (Math.random() - 0.5) * 0.03
    life[index] = 0
  }

  useEffect(() => {
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    for (let i = 0; i < count; i += 1) reset(i)
  }, [count, geometry, positions])

  useFrame((_, delta) => {
    const attr = geometry.getAttribute('position') as THREE.BufferAttribute
    for (let i = 0; i < count; i += 1) {
      const base = i * 3
      life[i] += delta
      if (life[i] > 0.5 || (!active && life[i] > 0.12)) {
        reset(i)
      }

      positions[base + 0] += velocities[base + 0] * delta
      positions[base + 1] += velocities[base + 1] * delta * (1 + intensity)
      positions[base + 2] += velocities[base + 2] * delta
    }
    attr.needsUpdate = true
  })

  return (
    <points geometry={geometry} position={[0, -0.2, 0]}>
      <pointsMaterial
        map={texture ?? undefined}
        color='#9ad7ff'
        size={0.06}
        sizeAttenuation
        transparent
        opacity={active ? 0.85 : 0.0}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

const IntegratedModule = ({
  engineRef,
  solarPanelRef,
  burnActive,
  burnIntensity,
}: {
  engineRef: { current: THREE.Mesh | null }
  solarPanelRef: { current: THREE.Mesh | null }
  burnActive: boolean
  burnIntensity: number
}) => {
  const foilNormal = useMemo(() => createRoughnessMap(), [])

  return (
    <group scale={1.38}>
      <mesh castShadow>
        <cylinderGeometry args={[0.085, 0.09, 0.16, 6]} />
        <meshPhysicalMaterial color='#d6b35f' metalness={0.85} roughness={0.36} clearcoat={0.28} clearcoatRoughness={0.22} normalMap={foilNormal ?? undefined} />
      </mesh>

      <mesh position={[0, 0.135, 0]} castShadow>
        <cylinderGeometry args={[0.052, 0.067, 0.12, 8]} />
        <meshPhysicalMaterial color='#ccb069' metalness={0.72} roughness={0.45} normalMap={foilNormal ?? undefined} />
      </mesh>

      <mesh ref={solarPanelRef} position={[0.27, 0.04, 0]} castShadow>
        <boxGeometry args={[0.42, 0.008, 0.16]} />
        <meshPhysicalMaterial color='#1b2d54' metalness={0.72} roughness={0.22} clearcoat={0.2} />
      </mesh>

      <mesh position={[0.27, 0.042, 0]}>
        <planeGeometry args={[0.4, 0.15]} />
        <meshBasicMaterial color='#2e4f8a' transparent opacity={0.24} />
      </mesh>

      <mesh position={[0, 0.23, 0]} castShadow>
        <boxGeometry args={[0.12, 0.028, 0.12]} />
        <meshPhysicalMaterial color='#8f9db3' metalness={0.4} roughness={0.58} />
      </mesh>

      {[
        [0.05, 0.16, 0.05],
        [0.05, 0.16, -0.05],
        [-0.05, 0.16, 0.05],
        [-0.05, 0.16, -0.05],
      ].map(([x, y, z], index) => (
        <mesh key={index} position={[x, y, z]} rotation={[0.25, 0, index % 2 ? -0.4 : 0.4]} castShadow>
          <cylinderGeometry args={[0.003, 0.004, 0.09, 8]} />
          <meshStandardMaterial color='#bec6d2' metalness={0.5} roughness={0.4} />
        </mesh>
      ))}

      <mesh position={[0.0, 0.285, 0.0]} castShadow>
        <cylinderGeometry args={[0.008, 0.008, 0.04, 10]} />
        <meshStandardMaterial color='#d6dde7' metalness={0.58} roughness={0.34} />
      </mesh>

      <mesh ref={engineRef} position={[0, -0.115, 0]} visible={burnActive}>
        <coneGeometry args={[0.026, 0.085, 18]} />
        <meshStandardMaterial color='#9edbff' emissive='#7fd3ff' emissiveIntensity={1.1 + burnIntensity * 1.2} transparent opacity={0.9} />
      </mesh>

      <OrbitThrustPlume active={burnActive} intensity={burnIntensity} />
    </group>
  )
}

const DeepSpaceScene = () => {
  const camera = useThree((state) => state.camera)
  const renderer = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const size = useThree((state) => state.size)
  const controlsRef = useRef<THREE.EventDispatcher | null>(null)
  const craftRef = useRef<THREE.Group>(null)
  const engineRef = useRef<THREE.Mesh>(null)
  const solarPanelRef = useRef<THREE.Mesh>(null)
  const plumeLightRef = useRef<THREE.PointLight>(null)
  const composerRef = useRef<EffectComposer | null>(null)
  const filmGrainPassRef = useRef<ShaderPass | null>(null)

  const currentPhaseId = useMissionStore((state) => state.currentPhaseId)
  const phaseElapsedSec = useMissionStore((state) => state.phaseElapsedSec)
  const cameraMode = useMissionStore((state) => state.cameraMode)

  const atmosphereMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.BackSide,
        uniforms: {
          sunDirection: { value: new THREE.Vector3(SUN_POSITION[0], SUN_POSITION[1], SUN_POSITION[2]).normalize() },
          rayleighColor: { value: new THREE.Color('#6dc6ff') },
          mieColor: { value: new THREE.Color('#d5eaff') },
        },
        vertexShader: `
          varying vec3 vWorldNormal;
          varying vec3 vViewDir;
          void main() {
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            vViewDir = normalize(cameraPosition - worldPos.xyz);
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform vec3 sunDirection;
          uniform vec3 rayleighColor;
          uniform vec3 mieColor;
          varying vec3 vWorldNormal;
          varying vec3 vViewDir;
          void main() {
            float viewAngle = max(dot(vWorldNormal, vViewDir), 0.0);
            float horizon = pow(1.0 - viewAngle, 2.2);
            float rayleigh = horizon * 0.9;
            float mie = pow(max(dot(vWorldNormal, sunDirection), 0.0), 10.0) * horizon;
            vec3 color = rayleighColor * rayleigh + mieColor * mie * 0.55;
            gl_FragColor = vec4(color, clamp(horizon * 0.52, 0.0, 0.62));
          }
        `,
      }),
    [],
  )

  const earthTexture = useMemo(() => makeEarthTexture(), [])
  const earthCloudTexture = useMemo(() => makeEarthCloudTexture(), [])
  const earthNightTexture = useMemo(() => makeNightLightsTexture(), [])
  const moonTexture = useMemo(() => makeMoonTexture(), [])
  const spaceCubeTexture = useMemo(() => makeSpaceCubeTexture(), [])

  const orbitPaths = useMemo(
    () => [
      { phaseId: 1, color: '#0f6b44', points: sampleEccentricOrbit(EARTH_POSITION, EARTH_RADIUS_UNITS * 3.4, 0.58, 0.16, 0.18) },
      { phaseId: 2, color: '#63b6ff', points: sampleEccentricOrbit(EARTH_POSITION, EARTH_RADIUS_UNITS * 5.0, 0.67, 0.23, 0.88) },
      { phaseId: 3, color: '#44f4ff', points: sampleEccentricOrbit(EARTH_POSITION, EARTH_RADIUS_UNITS * 6.8, 0.74, 0.29, 1.55) },
      { phaseId: 4, color: '#4bb0ff', points: sampleEccentricOrbit(EARTH_POSITION, EARTH_RADIUS_UNITS * 8.4, 0.79, 0.36, 2.15) },
      { phaseId: 5, color: '#ff4fd8', points: sampleEccentricOrbit(EARTH_POSITION, EARTH_MOON_DISTANCE_UNITS * 0.52, 0.82, 0.22, 0.04) },
    ],
    [],
  )
  const renderPhaseDuration = missionPhases[currentPhaseId].durationSec
  const renderProgress = renderPhaseDuration > 0 ? phaseElapsedSec / renderPhaseDuration : 0
  const renderPerigeeBurn = currentPhaseId >= 1 && currentPhaseId <= 4 && (renderProgress < 0.08 || renderProgress > 0.92)
  const renderTliBurn = currentPhaseId === 5
  const renderBurnActive = renderPerigeeBurn || renderTliBurn
  const renderBurnIntensity = renderBurnActive ? (renderTliBurn ? 1 : 0.72 + Math.sin(performance.now() * 0.01) * 0.12) : 0

  useEffect(() => {
    if (spaceCubeTexture) {
      scene.background = spaceCubeTexture
    }
    return () => {
      scene.background = null
    }
  }, [scene, spaceCubeTexture])

  useEffect(() => {
    const composer = new EffectComposer(renderer)
    composer.setSize(size.width, size.height)
    composer.setPixelRatio(renderer.getPixelRatio())
    composer.addPass(new RenderPass(scene, camera))

    const bloomPass = new UnrealBloomPass(new THREE.Vector2(size.width, size.height), 1.2, 0.3, 0.9)
    composer.addPass(bloomPass)

    const grainPass = new ShaderPass(createFilmGrainShader())
    composer.addPass(grainPass)

    composerRef.current = composer
    filmGrainPassRef.current = grainPass

    return () => {
      grainPass.material.dispose()
      bloomPass.dispose()
      composer.dispose()
      composerRef.current = null
      filmGrainPassRef.current = null
    }
  }, [camera, renderer, scene, size.height, size.width])

  useEffect(() => {
    const controls = controlsRef.current as unknown as { target: THREE.Vector3; update: () => void } | null

    if (cameraMode === 'free') {
      return
    }

    if (cameraMode === 'top-down') {
      gsap.to(camera.position, {
        duration: 1.1,
        x: EARTH_POSITION[0],
        y: 6.6,
        z: 0.001,
        ease: 'power2.inOut',
        onUpdate: () => controls?.update(),
      })
      if (controls) {
        gsap.to(controls.target, {
          duration: 1.0,
          x: EARTH_POSITION[0],
          y: EARTH_POSITION[1],
          z: EARTH_POSITION[2],
          onUpdate: () => controls.update(),
        })
      }
      return
    }

    if (cameraMode === 'cinematic') {
      const moonFocused = currentPhaseId >= 5
      const focusX = moonFocused ? MOON_POSITION[0] - EARTH_MOON_DISTANCE_UNITS * 0.09 : EARTH_MOON_DISTANCE_UNITS * 0.48
      const target = {
        x: focusX,
        y: moonFocused ? 0.02 : 0,
        z: 0,
      }
      const position = {
        x: focusX + (moonFocused ? 0.9 : 0.5),
        y: moonFocused ? 2.0 : 2.6,
        z: moonFocused ? 4.3 : 7.2,
      }

      gsap.to(camera.position, {
        duration: 1.25,
        x: position.x,
        y: position.y,
        z: position.z,
        ease: 'power2.inOut',
        onUpdate: () => controls?.update(),
      })

      if (controls) {
        gsap.to(controls.target, {
          duration: 1.15,
          x: target.x,
          y: target.y,
          z: target.z,
          ease: 'power2.inOut',
          onUpdate: () => controls.update(),
        })
      }

      gsap.to(camera, {
        duration: 1.0,
        fov: moonFocused ? 47 : 53,
        ease: 'power1.out',
        onUpdate: () => camera.updateProjectionMatrix(),
      })
      return
    }

    const preset = missionPhases[currentPhaseId].cameraPreset
    gsap.to(camera.position, {
      duration: 1.4,
      x: preset.position[0],
      y: preset.position[1],
      z: preset.position[2],
      ease: 'power2.inOut',
      onUpdate: () => controls?.update(),
    })

    if (controls) {
      gsap.to(controls.target, {
        duration: 1.25,
        x: preset.target[0],
        y: preset.target[1],
        z: preset.target[2],
        ease: 'power2.inOut',
        onUpdate: () => controls.update(),
      })
    }

    gsap.to(camera, {
      duration: 1.0,
      fov: preset.fov,
      ease: 'power1.out',
      onUpdate: () => camera.updateProjectionMatrix(),
    })
  }, [camera, cameraMode, currentPhaseId])

  useFrame((_, delta) => {
    if (filmGrainPassRef.current) {
      filmGrainPassRef.current.uniforms.time.value += delta
    }

    const { craftPosition, velocityDirection, currentPhaseId: phase, phaseElapsedSec: currentPhaseElapsedSec } = useMissionStore.getState()
    const localProgress = currentPhaseElapsedSec / missionPhases[phase].durationSec

    const perigeeBurn = phase >= 1 && phase <= 4 && (localProgress < 0.08 || localProgress > 0.92)
    const tliBurn = phase === 5
    const burnActive = perigeeBurn || tliBurn
    const burnIntensity = burnActive ? (tliBurn ? 1.0 : 0.72 + Math.sin(performance.now() * 0.01) * 0.12) : 0

    if (craftRef.current) {
      craftRef.current.position.set(craftPosition[0], craftPosition[1], craftPosition[2])
      craftRef.current.lookAt(
        new THREE.Vector3(
          craftPosition[0] - velocityDirection[0],
          craftPosition[1] - velocityDirection[1],
          craftPosition[2] - velocityDirection[2],
        ),
      )
    }

    if (solarPanelRef.current) {
      solarPanelRef.current.lookAt(new THREE.Vector3(SUN_POSITION[0], SUN_POSITION[1], SUN_POSITION[2]))
    }

    if (engineRef.current) {
      engineRef.current.visible = burnActive
      const pulse = 1 + Math.sin(performance.now() * 0.024) * 0.1
      engineRef.current.scale.setScalar((0.9 + burnIntensity * 0.45) * pulse)
    }

    if (plumeLightRef.current) {
      plumeLightRef.current.intensity = burnActive ? 1.7 + burnIntensity * 1.8 : 0
    }

    if (cameraMode === 'follow' && craftRef.current) {
      const craftPos = craftRef.current.position
      const desired = new THREE.Vector3(craftPos.x + 0.74, craftPos.y + 0.42, craftPos.z + 1.0)
      camera.position.lerp(desired, Math.min(1, delta * 2.2))
      camera.lookAt(craftPos)
    }

    if (cameraMode === 'top-down') {
      camera.lookAt(new THREE.Vector3(EARTH_POSITION[0], EARTH_POSITION[1], EARTH_POSITION[2]))
    }

    if (composerRef.current) {
      composerRef.current.render()
    }
  }, 1)

  return (
    <>
      <ambientLight intensity={0.12} />
      <directionalLight castShadow position={SUN_POSITION} intensity={1.25} shadow-mapSize-width={2048} shadow-mapSize-height={2048} />
      <Stars radius={170} depth={100} count={900} factor={3.2} saturation={0} fade speed={0.08} />

      <mesh position={EARTH_POSITION} receiveShadow castShadow>
        <sphereGeometry args={[EARTH_RADIUS_UNITS, 96, 96]} />
        <meshPhysicalMaterial map={earthTexture ?? undefined} color='#1b74c6' roughness={0.84} metalness={0.04} clearcoat={0.12} clearcoatRoughness={0.42} />
      </mesh>

      <mesh position={EARTH_POSITION}>
        <sphereGeometry args={[EARTH_RADIUS_UNITS * 1.008, 96, 96]} />
        <meshBasicMaterial map={earthNightTexture ?? undefined} transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

      <mesh position={EARTH_POSITION}>
        <sphereGeometry args={[EARTH_RADIUS_UNITS * 1.02, 96, 96]} />
        <meshStandardMaterial map={earthCloudTexture ?? undefined} transparent opacity={0.34} depthWrite={false} color='#f4f8ff' />
      </mesh>

      <mesh position={EARTH_POSITION} material={atmosphereMaterial}>
        <sphereGeometry args={[EARTH_RADIUS_UNITS * 1.05, 72, 72]} />
      </mesh>

      <mesh position={MOON_POSITION} castShadow receiveShadow>
        <sphereGeometry args={[MOON_RADIUS_UNITS * 2.6, 110, 110]} />
        <meshPhysicalMaterial map={moonTexture ?? undefined} color='#b0b7c3' roughness={0.98} metalness={0.02} clearcoat={0.05} emissive='#3d4655' emissiveIntensity={0.12} />
      </mesh>

      <mesh position={MOON_POSITION} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[MOON_RADIUS_UNITS * 1.25, MOON_RADIUS_UNITS * 1.42, 56]} />
        <meshBasicMaterial color='#cde7ff' transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {orbitPaths.map((orbit) => {
        const active = currentPhaseId === orbit.phaseId
        const completed = currentPhaseId > orbit.phaseId
        return (
          <Line
            key={orbit.phaseId}
            points={orbit.points}
            color={orbit.color}
            transparent
            opacity={active ? 1 : completed ? 0.42 : 0.16}
            lineWidth={active ? 2.55 : 1.2}
          />
        )
      })}

      <group ref={craftRef}>
        <IntegratedModule engineRef={engineRef} solarPanelRef={solarPanelRef} burnActive={renderBurnActive} burnIntensity={renderBurnIntensity} />
        <pointLight ref={plumeLightRef} position={[0, -0.25, 0]} color='#7cd6ff' distance={1.35} intensity={0} />
      </group>

      <OrbitControls ref={controlsRef as never} enablePan={false} enableZoom enabled={cameraMode === 'free'} dampingFactor={0.06} />
    </>
  )
}

interface MoonSurfaceSceneProps {
  cameraPreset: 'follow' | 'topdown' | 'free'
  surfacePhase: 'init' | 'ops'
  showInfo: boolean
  showGrid: boolean
  roverOffset: { x: number; z: number }
  deployedSensors: Array<{ id: string; type: 'temp' | 'plasma' | 'seismic' | 'chem'; x: number; z: number }>
}

const MoonSurfaceScene = ({ cameraPreset, surfacePhase, showInfo, showGrid, roverOffset, deployedSensors }: MoonSurfaceSceneProps) => {
  const camera = useThree((state) => state.camera)
  const controlsRef = useRef<THREE.EventDispatcher | null>(null)
  const currentPhaseId = useMissionStore((state) => state.currentPhaseId)
  const craftPosition = useMissionStore((state) => state.craftPosition)
  const phaseElapsedSec = useMissionStore((state) => state.phaseElapsedSec)
  const phaseProgress = phaseElapsedSec / missionPhases[currentPhaseId].durationSec
  const moonTexture = useMemo(() => makeMoonTexture(), [])
  const regolithMap = useMemo(() => createRoughnessMap(), [])
  const regolithDisp = useMemo(() => createRoughnessMap(), [])
  const goldFoilBump = useMemo(() => createRoughnessMap(), [])
  const flagTex = useMemo(() => makeIndiaFlagTexture(), [])
  const isroTex = useMemo(() => makeIsroTexture(), [])
  const landingTarget = getLandingTarget()
  const landingVector = useMemo(() => new THREE.Vector3(landingTarget[0], landingTarget[1], landingTarget[2]), [landingTarget])

  const surfaceNormal = useMemo(
    () => landingVector.clone().sub(new THREE.Vector3(MOON_POSITION[0], MOON_POSITION[1], MOON_POSITION[2])).normalize(),
    [landingVector],
  )

  const tangentA = useMemo(() => {
    const candidate = new THREE.Vector3(0, 1, 0).cross(surfaceNormal)
    if (candidate.length() < 1e-4) {
      return new THREE.Vector3(1, 0, 0)
    }
    return candidate.normalize()
  }, [surfaceNormal])

  const tangentB = useMemo(() => surfaceNormal.clone().cross(tangentA).normalize(), [surfaceNormal, tangentA])

  const surfaceQuat = useMemo(
    () => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), surfaceNormal),
    [surfaceNormal],
  )

  const landedDisplayPosition = useMemo<[number, number, number]>(() => {
    return [
      landingTarget[0] + surfaceNormal.x * 0.00003,
      landingTarget[1] + surfaceNormal.y * 0.00003,
      landingTarget[2] + surfaceNormal.z * 0.00003,
    ]
  }, [landingTarget, surfaceNormal])

  const descentDisplayPosition = useMemo<[number, number, number]>(() => {
    const start = landingVector.clone().add(surfaceNormal.clone().multiplyScalar(0.052)).add(tangentA.clone().multiplyScalar(0.01))
    const end = new THREE.Vector3(landedDisplayPosition[0], landedDisplayPosition[1], landedDisplayPosition[2])
    const t = THREE.MathUtils.smoothstep(phaseProgress, 0, 1)
    const p = start.lerp(end, t)
    return [p.x, p.y, p.z]
  }, [landedDisplayPosition, landingVector, phaseProgress, surfaceNormal, tangentA])

  const displayCraftPosition: [number, number, number] = currentPhaseId >= 8 ? landedDisplayPosition : currentPhaseId === 7 ? descentDisplayPosition : craftPosition

  const roverPosition = useMemo<[number, number, number]>(() => {
    return [
      landedDisplayPosition[0] + tangentA.x * (0.045 + roverOffset.x) - tangentB.x * (0.022 - roverOffset.z),
      landedDisplayPosition[1] + tangentA.y * (0.045 + roverOffset.x) - tangentB.y * (0.022 - roverOffset.z),
      landedDisplayPosition[2] + tangentA.z * (0.045 + roverOffset.x) - tangentB.z * (0.022 - roverOffset.z),
    ]
  }, [landedDisplayPosition, roverOffset.x, roverOffset.z, tangentA, tangentB])

  const sensorMarkers = useMemo(
    () =>
      deployedSensors.map((sensor) => {
        const marker: [number, number, number] = [
          landedDisplayPosition[0] + tangentA.x * (0.045 + sensor.x) - tangentB.x * (0.022 - sensor.z),
          landedDisplayPosition[1] + tangentA.y * (0.045 + sensor.x) - tangentB.y * (0.022 - sensor.z),
          landedDisplayPosition[2] + tangentA.z * (0.045 + sensor.x) - tangentB.z * (0.022 - sensor.z),
        ]
        return {
          ...sensor,
          position: marker,
        }
      }),
    [deployedSensors, landedDisplayPosition, tangentA, tangentB],
  )

  const distantEarthPosition = useMemo<[number, number, number]>(() => {
    return [
      landingTarget[0] + surfaceNormal.x * 0.14 + tangentA.x * 0.12 + tangentB.x * 0.03,
      landingTarget[1] + surfaceNormal.y * 0.14 + tangentA.y * 0.12 + tangentB.y * 0.03,
      landingTarget[2] + surfaceNormal.z * 0.14 + tangentA.z * 0.12 + tangentB.z * 0.03,
    ]
  }, [landingTarget, surfaceNormal, tangentA, tangentB])

  const moonSunPosition = useMemo<[number, number, number]>(() => {
    return [
      landingTarget[0] + surfaceNormal.x * 0.24 + tangentA.x * 0.12 + tangentB.x * 0.18,
      landingTarget[1] + surfaceNormal.y * 0.24 + tangentA.y * 0.12 + tangentB.y * 0.18,
      landingTarget[2] + surfaceNormal.z * 0.24 + tangentA.z * 0.12 + tangentB.z * 0.18,
    ]
  }, [landingTarget, surfaceNormal, tangentA, tangentB])

  const infoPoints = useMemo(
    () => [
      {
        key: 'lander',
        label: 'Vikram Lander',
        position: [displayCraftPosition[0], displayCraftPosition[1] + 0.016, displayCraftPosition[2]] as [number, number, number],
      },
      {
        key: 'rover',
        label: 'Pragyan Rover',
        position: [roverPosition[0], roverPosition[1] + 0.01, roverPosition[2]] as [number, number, number],
      },
      {
        key: 'mli',
        label: 'Gold MLI Insulation',
        position: [displayCraftPosition[0] + tangentA.x * 0.01, displayCraftPosition[1] + 0.012, displayCraftPosition[2] + tangentA.z * 0.01] as [number, number, number],
      },
      {
        key: 'footpad',
        label: 'Landing Footpad',
        position: [displayCraftPosition[0] + tangentB.x * 0.012, displayCraftPosition[1] - 0.003, displayCraftPosition[2] + tangentB.z * 0.012] as [number, number, number],
      },
      {
        key: 'earth',
        label: 'Distant Earth View',
        position: [distantEarthPosition[0], distantEarthPosition[1] + 0.008, distantEarthPosition[2]] as [number, number, number],
      },
    ],
    [displayCraftPosition, distantEarthPosition, roverPosition, tangentA, tangentB],
  )

  useEffect(() => {
    if (cameraPreset === 'free') {
      return
    }

    const controls = controlsRef.current as unknown as { target: THREE.Vector3; update: () => void } | null

    const descentBias = THREE.MathUtils.clamp(phaseProgress, 0, 1)
    const cameraAnchor =
      cameraPreset === 'topdown'
        ? landingVector
            .clone()
            .add(surfaceNormal.clone().multiplyScalar(0.08))
            .add(tangentA.clone().multiplyScalar(0.002))
        : new THREE.Vector3(displayCraftPosition[0], displayCraftPosition[1], displayCraftPosition[2])
            .add(surfaceNormal.clone().multiplyScalar(THREE.MathUtils.lerp(0.014, 0.006, descentBias)))
            .add(tangentA.clone().multiplyScalar(THREE.MathUtils.lerp(0.009, 0.0035, descentBias)))
            .add(tangentB.clone().multiplyScalar(0.003))

    gsap.to(camera.position, {
      duration: 1.2,
      x: cameraAnchor.x,
      y: cameraAnchor.y,
      z: cameraAnchor.z,
      ease: 'power2.inOut',
      onUpdate: () => controls?.update(),
    })

    if (controls) {
      gsap.to(controls.target, {
        duration: 1.1,
        x: landingVector.x,
        y: landingVector.y,
        z: landingVector.z,
        ease: 'power2.inOut',
        onUpdate: () => controls.update(),
      })
    }

    gsap.to(camera, {
      duration: 1.0,
      fov: cameraPreset === 'topdown' ? 38 : 41,
      ease: 'power1.out',
      onUpdate: () => camera.updateProjectionMatrix(),
    })
  }, [camera, cameraPreset, currentPhaseId, displayCraftPosition, landingVector, phaseProgress, surfaceNormal, tangentA, tangentB])

  useFrame((_, delta) => {
    if (cameraPreset === 'free') {
      return
    }

    const target =
      cameraPreset === 'topdown'
        ? landingVector
        : new THREE.Vector3(displayCraftPosition[0], displayCraftPosition[1], displayCraftPosition[2]).lerp(landingVector, 0.38)
    camera.lookAt(target)

    const desired =
      cameraPreset === 'topdown'
        ? landingVector
            .clone()
            .add(surfaceNormal.clone().multiplyScalar(0.081))
            .add(tangentA.clone().multiplyScalar(0.0015))
        : new THREE.Vector3(displayCraftPosition[0], displayCraftPosition[1], displayCraftPosition[2])
            .add(surfaceNormal.clone().multiplyScalar(0.012))
            .add(tangentA.clone().multiplyScalar(0.006))
            .add(tangentB.clone().multiplyScalar(0.004))
    camera.position.lerp(desired, Math.min(1, delta * 4.2))
  })

  return (
    <>
      <ambientLight intensity={0.11} color='#b8c8de' />
      <hemisphereLight intensity={0.12} color='#d5dfef' groundColor='#111217' />
      <directionalLight
        position={moonSunPosition}
        intensity={2.05}
        color='#f7f2df'
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <pointLight
        position={[displayCraftPosition[0] + 0.05, displayCraftPosition[1] + 0.035, displayCraftPosition[2] + 0.045]}
        intensity={0.22}
        distance={0.32}
        color='#b8dcff'
      />
      <Stars radius={90} depth={60} count={2200} factor={4} saturation={0} fade speed={0.15} />

      <mesh position={MOON_POSITION} castShadow receiveShadow>
        <sphereGeometry args={[MOON_RADIUS_UNITS, 120, 120]} />
        <meshStandardMaterial map={moonTexture ?? undefined} color='#a4abb6' roughness={1} metalness={0.02} />
      </mesh>

      <mesh position={distantEarthPosition}>
        <sphereGeometry args={[0.018, 36, 36]} />
        <meshStandardMaterial color='#4f9cff' emissive='#356dbf' emissiveIntensity={0.75} roughness={0.45} metalness={0.12} />
      </mesh>

      <group position={landingTarget} quaternion={surfaceQuat}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[1.45, 1.45, 180, 180]} />
          <meshStandardMaterial
            color='#9aa3b1'
            roughness={0.98}
            metalness={0.02}
            map={regolithMap ?? undefined}
            displacementMap={regolithDisp ?? undefined}
            displacementScale={0.008}
          />
        </mesh>

        {showGrid && <gridHelper args={[0.58, 16, '#6f7a92', '#414959']} position={[0, 0.0002, 0]} />}

        {[
          [-0.52, 0.016, 0.42, 0.065],
          [0.47, 0.014, 0.35, 0.058],
          [-0.54, 0.02, -0.22, 0.072],
          [0.44, 0.016, -0.43, 0.062],
          [-0.24, 0.012, -0.62, 0.068],
        ].map((entry, index) => (
          <mesh key={`boulder-${index}`} position={[entry[0], entry[1], entry[2]]} castShadow receiveShadow>
            <dodecahedronGeometry args={[entry[3], 1]} />
            <meshStandardMaterial color='#707a89' roughness={0.95} metalness={0.02} />
          </mesh>
        ))}
      </group>

      <group position={landingTarget} quaternion={surfaceQuat}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[0.055, 56]} />
          <meshStandardMaterial color='#7f8896' roughness={1} metalness={0.01} />
        </mesh>

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.002, 0.001, -0.001]}>
          <ringGeometry args={[0.007, 0.012, 40]} />
          <meshBasicMaterial color='#88f7ff' side={THREE.DoubleSide} transparent opacity={0.86} />
        </mesh>

        {Array.from({ length: 18 }).map((_, index) => {
          const angle = (index / 18) * Math.PI * 2
          const radius = 0.01 + (index % 6) * 0.006
          return (
            <mesh key={index} position={[Math.cos(angle) * radius, -0.001 + (index % 3) * 0.0012, Math.sin(angle) * radius]}>
              <sphereGeometry args={[0.0016 + (index % 4) * 0.0012, 10, 10]} />
              <meshStandardMaterial color='#949eac' roughness={1} />
            </mesh>
          )
        })}

        {Array.from({ length: 6 }).map((_, index) => {
          const craterRadius = 0.011 + index * 0.005
          return (
            <mesh key={`crater-${index}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0006 + index * 0.0002, 0]}>
              <ringGeometry args={[craterRadius, craterRadius + 0.0009, 28]} />
              <meshBasicMaterial color='#5f6876' side={THREE.DoubleSide} transparent opacity={0.45 - index * 0.05} />
            </mesh>
          )
        })}
      </group>

      <group position={displayCraftPosition} quaternion={surfaceQuat}>
        <group scale={10.5}>
        <mesh castShadow>
          <cylinderGeometry args={[0.012, 0.015, 0.016, 8]} />
          <meshPhysicalMaterial
            color='#d8ba6e'
            metalness={0.32}
            roughness={0.52}
            clearcoat={0.72}
            clearcoatRoughness={0.22}
            bumpMap={goldFoilBump ?? undefined}
            bumpScale={0.00085}
            emissive='#33240b'
            emissiveIntensity={0.18}
          />
        </mesh>

        <mesh position={[0, 0.011, 0]} castShadow>
          <boxGeometry args={[0.021, 0.006, 0.021]} />
          <meshPhysicalMaterial
            color='#c7ac64'
            metalness={0.3}
            roughness={0.5}
            clearcoat={0.55}
            clearcoatRoughness={0.24}
            bumpMap={goldFoilBump ?? undefined}
            bumpScale={0.00065}
          />
        </mesh>

        <mesh position={[0.017, 0.005, 0]} castShadow>
          <boxGeometry args={[0.02, 0.0016, 0.011]} />
          <meshPhysicalMaterial color='#1f355e' metalness={0.35} roughness={0.24} clearcoat={0.38} />
        </mesh>

        {[[-0.01, -0.008, -0.01], [0.01, -0.008, -0.01], [-0.01, -0.008, 0.01], [0.01, -0.008, 0.01]].map((entry, index) => (
          <group key={index} position={[entry[0], entry[1], entry[2]]}>
            <mesh rotation={[0.95, 0, index % 2 ? 0.5 : -0.5]} castShadow>
              <cylinderGeometry args={[0.0009, 0.0011, 0.015, 8]} />
              <meshStandardMaterial color='#cfd6df' metalness={0.25} roughness={0.42} />
            </mesh>
            <mesh position={[0, -0.0055, 0]} castShadow>
              <cylinderGeometry args={[0.0022, 0.0022, 0.0015, 12]} />
              <meshStandardMaterial color='#b5bec8' metalness={0.2} roughness={0.55} />
            </mesh>
          </group>
        ))}

        <mesh position={[0, -0.011, 0]}>
          <coneGeometry args={[0.003, 0.007, 10]} />
          <meshStandardMaterial color='#6f7d90' metalness={0.52} roughness={0.42} />
        </mesh>

        <mesh position={[0.0, 0.0038, 0.0152]}>
          <planeGeometry args={[0.0115, 0.007]} />
          <meshBasicMaterial map={flagTex ?? undefined} transparent side={THREE.DoubleSide} />
        </mesh>

        <mesh position={[0.0152, 0.0038, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.0125, 0.007]} />
          <meshBasicMaterial map={isroTex ?? undefined} transparent side={THREE.DoubleSide} />
        </mesh>

        <group position={[tangentA.x * 0.02 - tangentB.x * 0.01, tangentA.y * 0.02 - tangentB.y * 0.01, tangentA.z * 0.02 - tangentB.z * 0.01]}>
          <mesh castShadow>
            <boxGeometry args={[0.01, 0.005, 0.007]} />
            <meshPhysicalMaterial
              color='#c6a35e'
              metalness={0.28}
              roughness={0.5}
              clearcoat={0.5}
              clearcoatRoughness={0.25}
              bumpMap={goldFoilBump ?? undefined}
              bumpScale={0.00055}
            />
          </mesh>
          <mesh position={[0, 0.005, 0]} castShadow>
            <boxGeometry args={[0.012, 0.0014, 0.008]} />
            <meshPhysicalMaterial color='#1f3459' metalness={0.33} roughness={0.22} clearcoat={0.34} />
          </mesh>
          {[-0.004, 0, 0.004].flatMap((x) => [-0.0042, 0.0042].map((z) => [x, z])).map((entry, index) => (
            <mesh key={index} position={[entry[0], -0.0034, entry[1]]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.0015, 0.0015, 0.0012, 12]} />
              <meshStandardMaterial color='#adb7c4' metalness={0.22} roughness={0.46} />
            </mesh>
          ))}
        </group>
        </group>
      </group>

      <mesh position={roverPosition}>
        <sphereGeometry args={[0.0052, 10, 10]} />
        <meshBasicMaterial color={surfacePhase === 'ops' ? '#9ce2ff' : '#7d8795'} transparent opacity={surfacePhase === 'ops' ? 0.72 : 0.5} />
      </mesh>

      {sensorMarkers.map((sensor) => (
        <group key={sensor.id} position={sensor.position}>
          <mesh>
            <cylinderGeometry args={[0.0013, 0.0013, 0.008, 10]} />
            <meshStandardMaterial
              color={sensor.type === 'temp' ? '#ffd37f' : sensor.type === 'plasma' ? '#8ed0ff' : sensor.type === 'seismic' ? '#bca0ff' : '#8ff0b0'}
              metalness={0.25}
              roughness={0.4}
              emissive={sensor.type === 'temp' ? '#6a4b1a' : sensor.type === 'plasma' ? '#1f4e78' : sensor.type === 'seismic' ? '#412d78' : '#1d5f42'}
              emissiveIntensity={0.45}
            />
          </mesh>
          <mesh position={[0, 0.005, 0]}>
            <sphereGeometry args={[0.0019, 10, 10]} />
            <meshStandardMaterial color='#d9e5f2' emissive='#b8dcff' emissiveIntensity={0.35} roughness={0.28} metalness={0.16} />
          </mesh>
        </group>
      ))}

      {surfacePhase === 'init' && phaseProgress > 0.4 && (
        <>
          <mesh position={[displayCraftPosition[0], displayCraftPosition[1] - 0.008, displayCraftPosition[2]]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.022, 24]} />
            <meshBasicMaterial color='#d3d9e3' transparent opacity={0.09} />
          </mesh>
          {currentPhaseId === 7 && (
            <mesh position={[displayCraftPosition[0], displayCraftPosition[1] - 0.006, displayCraftPosition[2]]}>
              <coneGeometry args={[0.012, 0.028, 14]} />
              <meshStandardMaterial color='#f6bd86' emissive='#ff9c63' emissiveIntensity={0.55} transparent opacity={0.2} />
            </mesh>
          )}
        </>
      )}

      {showInfo &&
        infoPoints.map((point) => (
          <Html key={point.key} position={point.position} distanceFactor={8.5} transform occlude>
            <div
              style={{
                padding: '3px 7px',
                borderRadius: '999px',
                border: '1px solid rgba(125, 211, 252, 0.45)',
                background: 'rgba(2, 6, 23, 0.84)',
                color: '#e2f2ff',
                fontSize: '10px',
                letterSpacing: '0.06em',
                whiteSpace: 'nowrap',
              }}
            >
              {point.label}
            </div>
          </Html>
        ))}

      <OrbitControls
        ref={controlsRef as never}
        enablePan={false}
        enableZoom
        enabled={cameraPreset === 'free'}
        dampingFactor={0.06}
        target={landingVector}
      />
    </>
  )
}

interface MissionSceneProps {
  sceneMode: SceneMode
  moonCameraPreset: 'follow' | 'topdown' | 'free'
  moonSurfacePhase: 'init' | 'ops'
  showMoonInfo: boolean
  showMoonGrid: boolean
  roverOffset: { x: number; z: number }
  deployedSensors: Array<{ id: string; type: 'temp' | 'plasma' | 'seismic' | 'chem'; x: number; z: number }>
}

export const MissionScene = ({ sceneMode, moonCameraPreset, moonSurfacePhase, showMoonInfo, showMoonGrid, roverOffset, deployedSensors }: MissionSceneProps) => {
  if (sceneMode === 'earth') {
    return <EarthLaunchScene />
  }

  if (sceneMode === 'moon') {
    return (
      <MoonSurfaceScene
        cameraPreset={moonCameraPreset}
        surfacePhase={moonSurfacePhase}
        showInfo={showMoonInfo}
        showGrid={showMoonGrid}
        roverOffset={roverOffset}
        deployedSensors={deployedSensors}
      />
    )
  }

  return <DeepSpaceScene />
}
