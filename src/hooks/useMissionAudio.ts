import { useEffect, useRef } from 'react'
import { useMissionStore } from '../store/missionStore'
import { missionAudio } from '../utils/audio/missionAudio'

export const useMissionAudio = () => {
  const currentPhaseId = useMissionStore((state) => state.currentPhaseId)
  const isPlaying = useMissionStore((state) => state.isPlaying)
  const phaseRef = useRef(currentPhaseId)

  useEffect(() => {
    const unlock = () => {
      missionAudio.unlock()
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }

    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  useEffect(() => {
    if (phaseRef.current === currentPhaseId) {
      return
    }

    missionAudio.phaseBeep()

    if (currentPhaseId === 0) {
      missionAudio.launchRumble()
    }

    if (currentPhaseId === 2 || currentPhaseId === 3 || currentPhaseId === 5 || currentPhaseId === 7) {
      missionAudio.burnCue()
    }

    phaseRef.current = currentPhaseId
  }, [currentPhaseId])

  useEffect(() => {
    if (!isPlaying) {
      missionAudio.phaseBeep()
    }
  }, [isPlaying])
}
