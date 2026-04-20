export type CameraMode = 'cinematic' | 'follow' | 'top-down' | 'free'
export type SceneMode = 'earth' | 'space' | 'moon'

export interface CameraPreset {
  position: [number, number, number]
  target: [number, number, number]
  fov: number
}

export interface MissionPhaseDefinition {
  id: number
  key: string
  label: string
  durationSec: number
  cameraPreset: CameraPreset
}

export const getSceneModeForPhase = (phaseId: number): SceneMode => {
  if (phaseId <= 0) {
    return 'earth'
  }

  if (phaseId >= 7) {
    return 'moon'
  }

  return 'space'
}

export const missionPhases: MissionPhaseDefinition[] = [
  {
    id: 0,
    key: 'launch',
    label: 'Launch',
    durationSec: 24,
    cameraPreset: {
      position: [3.6, 1.9, 2.4],
      target: [0.9, 0.1, 0],
      fov: 48,
    },
  },
  {
    id: 1,
    key: 'earthParkingOrbit',
    label: 'Earth Parking Orbit',
    durationSec: 28,
    cameraPreset: {
      position: [0.4, 2.2, 3.1],
      target: [0, 0, 0],
      fov: 38,
    },
  },
  {
    id: 2,
    key: 'orbitRaising',
    label: 'Orbit Raising Maneuvers',
    durationSec: 34,
    cameraPreset: {
      position: [1.4, 2.4, 2.8],
      target: [0, 0, 0],
      fov: 40,
    },
  },
  {
    id: 3,
    key: 'tli',
    label: 'Trans Lunar Injection (TLI)',
    durationSec: 28,
    cameraPreset: {
      position: [4.8, 2.1, 2.2],
      target: [2.2, 0, 0],
      fov: 42,
    },
  },
  {
    id: 4,
    key: 'cruise',
    label: 'Cruise Phase',
    durationSec: 40,
    cameraPreset: {
      position: [9.8, 1.3, 2.4],
      target: [8.2, 0, 0],
      fov: 40,
    },
  },
  {
    id: 5,
    key: 'loi',
    label: 'Translunar Injection (TLI Burn)',
    durationSec: 28,
    cameraPreset: {
      position: [7.6, 2.2, 1.3],
      target: [5.6, 0, 0],
      fov: 36,
    },
  },
  {
    id: 6,
    key: 'landerSeparation',
    label: 'Lander Separation',
    durationSec: 24,
    cameraPreset: {
      position: [12.4, 1.2, 1.6],
      target: [11.4, 0, 0],
      fov: 35,
    },
  },
  {
    id: 7,
    key: 'poweredDescent',
    label: 'Powered Descent',
    durationSec: 36,
    cameraPreset: {
      position: [11.9, 0.7, 0.8],
      target: [11.4, -0.12, 0],
      fov: 33,
    },
  },
  {
    id: 8,
    key: 'softLanding',
    label: 'Soft Landing',
    durationSec: 30,
    cameraPreset: {
      position: [11.8, 0.36, 0.6],
      target: [11.4, -0.2, 0],
      fov: 36,
    },
  },
]

export const speedPresets = [1, 10, 100] as const

export type MissionStatus = 'ACTIVE' | 'CRITICAL' | 'LANDED'

export interface TelemetrySnapshot {
  altitudeKm: number
  velocityKmS: number
  distanceFromEarthKm: number
  distanceFromMoonKm: number
  fuelPercent: number
  missionElapsedSec: number
}

export interface MissionLogEntry {
  id: string
  timeSec: number
  phaseId: number
  level: 'INFO' | 'WARN' | 'SUCCESS'
  text: string
}
