import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import type { SceneMode } from '../../models/mission'
import { MissionScene } from '../../scenes/MissionScene'

interface MissionViewportProps {
  sceneMode: SceneMode
  moonCameraPreset: 'follow' | 'topdown' | 'free'
  moonSurfacePhase: 'init' | 'ops'
  showMoonInfo: boolean
  showMoonGrid: boolean
  roverOffset: { x: number; z: number }
  deployedSensors: Array<{ id: string; type: 'temp' | 'plasma' | 'seismic' | 'chem'; x: number; z: number }>
}

export const MissionViewport = ({ sceneMode, moonCameraPreset, moonSurfacePhase, showMoonInfo, showMoonGrid, roverOffset, deployedSensors }: MissionViewportProps) => {
  return (
    <div className='absolute inset-0 h-full w-full'>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [4.2, 1.35, 5.4], fov: 45, near: 0.01, far: 1000 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', logarithmicDepthBuffer: true }}
      >
        <color attach='background' args={sceneMode === 'earth' ? ['#08111f'] : sceneMode === 'moon' ? ['#1a1d25'] : ['#020611']} />
        <fog attach='fog' args={sceneMode === 'earth' ? ['#08111f', 6, 24] : sceneMode === 'moon' ? ['#1a1d25', 6, 28] : ['#020611', 18, 80]} />
        <Suspense fallback={null}>
          <MissionScene
            sceneMode={sceneMode}
            moonCameraPreset={moonCameraPreset}
            moonSurfacePhase={moonSurfacePhase}
            showMoonInfo={showMoonInfo}
            showMoonGrid={showMoonGrid}
            roverOffset={roverOffset}
            deployedSensors={deployedSensors}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
