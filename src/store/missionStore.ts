import { create } from 'zustand'
import { missionPhases, type CameraMode, type MissionLogEntry, type MissionStatus, type TelemetrySnapshot } from '../models/mission'
import { getCraftState, getFuelPercent, getVelocityKmS } from '../utils/trajectory/missionTrajectory'

interface MissionStore {
  currentPhaseId: number
  phaseElapsedSec: number
  missionElapsedSec: number
  isPlaying: boolean
  speed: 1 | 10 | 100
  cameraMode: CameraMode
  telemetry: TelemetrySnapshot
  craftPosition: [number, number, number]
  velocityDirection: [number, number, number]
  logs: MissionLogEntry[]
  setCameraMode: (mode: CameraMode) => void
  setSpeed: (speed: 1 | 10 | 100) => void
  togglePlayback: () => void
  jumpToPhase: (phaseId: number) => void
  tick: (deltaSec: number) => void
}

const makeLog = (phaseId: number, timeSec: number, level: MissionLogEntry['level'], text: string): MissionLogEntry => ({
  id: `${phaseId}-${timeSec}-${Math.random().toString(36).slice(2, 8)}`,
  timeSec,
  phaseId,
  level,
  text,
})

const getPhaseProgress = (phaseId: number, phaseElapsedSec: number) => {
  const phase = missionPhases[phaseId]
  return Math.max(0, Math.min(1, phaseElapsedSec / phase.durationSec))
}

const getStatus = (phaseId: number): MissionStatus => {
  if (phaseId >= 8) return 'LANDED'
  if (phaseId === 7) return 'CRITICAL'
  return 'ACTIVE'
}

const buildTelemetry = (phaseId: number, phaseElapsedSec: number, missionElapsedSec: number): TelemetrySnapshot => {
  const progress = getPhaseProgress(phaseId, phaseElapsedSec)
  const craftState = getCraftState(phaseId, progress)

  return {
    altitudeKm: craftState.altitudeKm,
    velocityKmS: getVelocityKmS(phaseId, progress),
    distanceFromEarthKm: craftState.distanceFromEarthKm,
    distanceFromMoonKm: craftState.distanceFromMoonKm,
    fuelPercent: getFuelPercent(phaseId, progress),
    missionElapsedSec,
  }
}

const phaseStartLog = (phaseId: number): string => {
  const phase = missionPhases[phaseId]
  if (phaseId === 0) return `LVM3 ignition and liftoff initiated for ${phase.label}.`
  if (phaseId === 2) return 'Orbit raising burn window opened; apogee ramp started.'
  if (phaseId === 3) return 'Trans-lunar injection burn underway.'
  if (phaseId === 5) return 'Lunar orbit insertion burn committed.'
  if (phaseId === 7) return 'Powered descent sequence locked with hazard checks.'
  if (phaseId === 8) return 'Touchdown confirmation received from Vikram lander.'
  return `${phase.label} phase active.`
}

export const useMissionStore = create<MissionStore>((set, get) => {
  const initialTelemetry = buildTelemetry(0, 0, 0)
  const initialCraft = getCraftState(0, 0)

  return {
    currentPhaseId: 0,
    phaseElapsedSec: 0,
    missionElapsedSec: 0,
    isPlaying: true,
    speed: 1,
    cameraMode: 'cinematic',
    telemetry: initialTelemetry,
    craftPosition: initialCraft.position,
    velocityDirection: initialCraft.velocityDirection,
    logs: [makeLog(0, 0, 'INFO', 'Mission simulation online. Countdown locked.')],
    setCameraMode: (mode) => set({ cameraMode: mode }),
    setSpeed: (speed) => set({ speed }),
    togglePlayback: () => set((state) => ({ isPlaying: !state.isPlaying })),
    jumpToPhase: (phaseId) => {
      const clamped = Math.max(0, Math.min(missionPhases.length - 1, phaseId))
      const telemetry = buildTelemetry(clamped, 0, get().missionElapsedSec)
      const craft = getCraftState(clamped, 0)

      set((state) => ({
        currentPhaseId: clamped,
        phaseElapsedSec: 0,
        telemetry,
        craftPosition: craft.position,
        velocityDirection: craft.velocityDirection,
        logs: [
          ...state.logs,
          makeLog(clamped, state.missionElapsedSec, 'INFO', `Manual jump to ${missionPhases[clamped].label}.`),
        ].slice(-80),
      }))
    },
    tick: (deltaSec) => {
      const state = get()
      if (!state.isPlaying) {
        return
      }

      const scaledDelta = deltaSec * state.speed
      const currentPhase = missionPhases[state.currentPhaseId]
      let nextPhaseElapsed = state.phaseElapsedSec + scaledDelta
      let nextMissionElapsed = state.missionElapsedSec + scaledDelta
      let nextPhaseId = state.currentPhaseId
      const newLogs: MissionLogEntry[] = []

      if (nextPhaseElapsed >= currentPhase.durationSec && state.currentPhaseId < missionPhases.length - 1) {
        nextPhaseId += 1
        nextPhaseElapsed = 0
        newLogs.push(makeLog(nextPhaseId, nextMissionElapsed, 'SUCCESS', phaseStartLog(nextPhaseId)))
      }

      const progress = getPhaseProgress(nextPhaseId, nextPhaseElapsed)
      const craft = getCraftState(nextPhaseId, progress)
      const telemetry = buildTelemetry(nextPhaseId, nextPhaseElapsed, nextMissionElapsed)

      if (nextPhaseId === 0 && progress < 0.1) {
        newLogs.push(makeLog(nextPhaseId, nextMissionElapsed, 'WARN', 'Telemetry lock synced with launch vehicle bus.'))
      }

      set((prev) => ({
        currentPhaseId: nextPhaseId,
        phaseElapsedSec: nextPhaseElapsed,
        missionElapsedSec: nextMissionElapsed,
        telemetry,
        craftPosition: craft.position,
        velocityDirection: craft.velocityDirection,
        logs: [...prev.logs, ...newLogs].slice(-80),
      }))
    },
  }
})

export const missionSelectors = {
  getStatus,
  getPhaseProgress,
}
