import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { SceneMode } from '../models/mission'

interface UseMissionNarrationArgs {
  currentPhaseId: number
  sceneMode: SceneMode
  moonSurfacePhase: 'init' | 'ops'
}

const phaseNarration: Record<number, string> = {
  0: 'Launch phase. LVM3 lifts Chandrayaan-3 from Sriharikota and injects it into Earth parking orbit.',
  1: 'Earth parking orbit phase. Initial checks are stable while preparing for orbit raising maneuvers.',
  2: 'Orbit raising phase. Successive burns increase apogee to prepare for trans-lunar injection.',
  3: 'Trans-lunar injection phase. The spacecraft commits to the trajectory toward lunar sphere of influence.',
  4: 'Cruise phase. Navigation and health monitoring continue during Earth to Moon transfer.',
  5: 'Lunar orbit insertion phase. Braking maneuvers capture the spacecraft into lunar orbit.',
  6: 'Lander separation phase. Vikram separates from propulsion module to begin landing operations.',
  7: 'Powered descent phase. Vikram reduces horizontal velocity, reorients vertically, and performs hazard-aware descent.',
  8: 'Soft landing phase. Vikram is on the lunar surface near the south polar region, enabling Pragyan surface science.',
}

const sceneNarration: Record<SceneMode, string> = {
  earth: 'Earth scene. This stage demonstrates launch dynamics and ascent energy from Earth.',
  space: 'Orbit scene. This stage shows mission transfer logic, trajectory shaping, and lunar approach.',
  moon: 'Moon scene. This stage focuses on south-pole landing conditions, rover deployment, and in-situ science.',
}

export const useMissionNarration = ({ currentPhaseId, sceneMode, moonSurfacePhase }: UseMissionNarrationArgs) => {
  const [enabled, setEnabled] = useState(false)
  const [rate, setRate] = useState(1)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [voiceName, setVoiceName] = useState('')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [lastSpokenText, setLastSpokenText] = useState('')

  const hasSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window
  const phaseRef = useRef<number>(currentPhaseId)
  const sceneRef = useRef<SceneMode>(sceneMode)
  const moonPhaseRef = useRef<'init' | 'ops'>(moonSurfacePhase)

  const selectedVoice = useMemo(() => voices.find((voice) => voice.name === voiceName) ?? null, [voiceName, voices])

  const stop = useCallback(() => {
    if (!hasSpeech) return
    window.speechSynthesis.cancel()
    setIsSpeaking(false)
  }, [hasSpeech])

  const speak = useCallback(
    (text: string) => {
      if (!hasSpeech || !enabled || !text.trim()) return

      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.rate = rate
      utterance.pitch = 1
      utterance.volume = 1

      if (selectedVoice) {
        utterance.voice = selectedVoice
      }

      utterance.onstart = () => setIsSpeaking(true)
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => setIsSpeaking(false)

      setLastSpokenText(text)
      window.speechSynthesis.speak(utterance)
    },
    [enabled, hasSpeech, rate, selectedVoice],
  )

  const speakOverview = useCallback(() => {
    const text =
      'Chandrayaan-3 mission overview. Objective one: safe and soft lunar landing. Objective two: demonstrate rover mobility. Objective three: perform in-situ lunar science. The mission flows from launch and orbit raising to trans-lunar injection, lunar orbit insertion, lander separation, powered descent, and soft landing near the lunar south pole.'
    speak(text)
  }, [speak])

  const replay = useCallback(() => {
    if (lastSpokenText) {
      speak(lastSpokenText)
    }
  }, [lastSpokenText, speak])

  useEffect(() => {
    if (!hasSpeech) {
      return
    }

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices()
      setVoices(available)
      if (!voiceName && available.length > 0) {
        const preferred = available.find((voice) => /en-IN|hi-IN|en-US/i.test(voice.lang)) ?? available[0]
        setVoiceName(preferred.name)
      }
    }

    loadVoices()
    window.speechSynthesis.onvoiceschanged = loadVoices

    return () => {
      window.speechSynthesis.onvoiceschanged = null
    }
  }, [hasSpeech, voiceName])

  useEffect(() => {
    if (!enabled) {
      stop()
      return
    }

    const onboarding =
      'Voice guide enabled. Use scene switcher to move between launch, orbit, and moon surface operations while narration follows mission state.'
    speak(onboarding)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled])

  useEffect(() => {
    if (!enabled) return

    if (phaseRef.current !== currentPhaseId) {
      phaseRef.current = currentPhaseId
      speak(phaseNarration[currentPhaseId] ?? 'Mission phase updated.')
    }
  }, [currentPhaseId, enabled, speak])

  useEffect(() => {
    if (!enabled) return

    if (sceneRef.current !== sceneMode) {
      sceneRef.current = sceneMode
      speak(sceneNarration[sceneMode])
    }
  }, [enabled, sceneMode, speak])

  useEffect(() => {
    if (!enabled || sceneMode !== 'moon') return

    if (moonPhaseRef.current !== moonSurfacePhase) {
      moonPhaseRef.current = moonSurfacePhase
      speak(
        moonSurfacePhase === 'init'
          ? 'Initialization and checkout mode selected. Systems validation and deployment checks are active.'
          : 'Active surface operations selected. Rover mobility and science payload activities are active.',
      )
    }
  }, [enabled, moonSurfacePhase, sceneMode, speak])

  useEffect(() => {
    return () => stop()
  }, [stop])

  return {
    hasSpeech,
    enabled,
    setEnabled,
    rate,
    setRate,
    voices,
    voiceName,
    setVoiceName,
    isSpeaking,
    speakOverview,
    replay,
    stop,
  }
}
