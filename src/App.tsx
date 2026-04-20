import { useState } from 'react'
import { MissionViewport } from './components/canvas/MissionViewport'
import { ExperienceModesPanel } from './components/ui/ExperienceModesPanel'
import { MissionKnowledgePanel } from './components/ui/MissionKnowledgePanel'
import { MoonGamePanel } from './components/ui/MoonGamePanel'
import { PlaybackBar } from './components/ui/PlaybackBar'
import { SceneModeSwitcher } from './components/ui/SceneModeSwitcher'
import { useMissionAudio } from './hooks/useMissionAudio'
import { useMissionClock } from './hooks/useMissionClock'
import { useMoonSurfaceGame } from './hooks/useMoonSurfaceGame'
import { useMissionNarration } from './hooks/useMissionNarration'
import { missionSelectors, useMissionStore } from './store/missionStore'
import { getSceneModeForPhase, type CameraMode } from './models/mission'

const orbitPhaseOptions = [
  { id: 1, label: 'GTO Orbit 1' },
  { id: 2, label: 'GTO Orbit 2' },
  { id: 3, label: 'GTO Orbit 3' },
  { id: 4, label: 'GTO Orbit 4' },
  { id: 5, label: 'Translunar Injection' },
] as const

const orbitCameraOptions: Array<{ id: CameraMode; label: string }> = [
  { id: 'cinematic', label: 'Cinematic' },
  { id: 'follow', label: 'Follow Rocket' },
  { id: 'top-down', label: 'Top-Down Earth' },
  { id: 'free', label: 'Free Look' },
]

type MoonCameraPreset = 'follow' | 'topdown' | 'free'
type MoonSurfacePhase = 'init' | 'ops'

function App() {
  useMissionClock()
  useMissionAudio()

  const [moonCameraPreset, setMoonCameraPreset] = useState<MoonCameraPreset>('follow')
  const [moonSurfacePhase, setMoonSurfacePhase] = useState<MoonSurfacePhase>('ops')
  const [showMoonInfo, setShowMoonInfo] = useState(true)
  const [showMoonGrid, setShowMoonGrid] = useState(false)
  const [showKnowledge, setShowKnowledge] = useState(false)

  const currentPhaseId = useMissionStore((state) => state.currentPhaseId)
  const phaseElapsedSec = useMissionStore((state) => state.phaseElapsedSec)
  const isPlaying = useMissionStore((state) => state.isPlaying)
  const speed = useMissionStore((state) => state.speed)
  const telemetry = useMissionStore((state) => state.telemetry)
  const cameraMode = useMissionStore((state) => state.cameraMode)
  const togglePlayback = useMissionStore((state) => state.togglePlayback)
  const setSpeed = useMissionStore((state) => state.setSpeed)
  const setCameraMode = useMissionStore((state) => state.setCameraMode)
  const jumpToPhase = useMissionStore((state) => state.jumpToPhase)

  const phaseProgress = missionSelectors.getPhaseProgress(currentPhaseId, phaseElapsedSec)
  const missionStatus = missionSelectors.getStatus(currentPhaseId)
  const sceneMode = getSceneModeForPhase(currentPhaseId)
  const showDashboard = sceneMode === 'space'
  const showMoonPanel = sceneMode === 'moon'
  const moonAltitudeMeters = 0
  const moonVelocityMetersPerSecond = 0

  const narration = useMissionNarration({
    currentPhaseId,
    sceneMode,
    moonSurfacePhase,
  })

  const moonGame = useMoonSurfaceGame(sceneMode)

  const handleSceneSelect = (targetScene: 'earth' | 'space' | 'moon') => {
    if (targetScene === 'earth') {
      jumpToPhase(0)
      setCameraMode('cinematic')
      return
    }

    if (targetScene === 'space') {
      jumpToPhase(2)
      setCameraMode('cinematic')
      return
    }

    jumpToPhase(7)
    setCameraMode('cinematic')
    setMoonCameraPreset('follow')
    setMoonSurfacePhase('ops')
  }

  const handleOrbitPhaseSelect = (phaseId: number) => {
    jumpToPhase(phaseId)
    setCameraMode('cinematic')
  }

  return (
    <div className='relative h-screen w-screen overflow-hidden bg-[#020611] text-slate-100'>
      <div className='absolute inset-0 grid-noise bg-[radial-gradient(circle_at_15%_10%,rgba(56,189,248,0.2),transparent_36%),radial-gradient(circle_at_82%_95%,rgba(16,185,129,0.16),transparent_36%)]' />
      <MissionViewport
        sceneMode={sceneMode}
        moonCameraPreset={moonCameraPreset}
        moonSurfacePhase={moonSurfacePhase}
        showMoonInfo={showMoonInfo}
        showMoonGrid={showMoonGrid}
        roverOffset={moonGame.rover}
        deployedSensors={moonGame.deployedSensors}
      />
      <SceneModeSwitcher activeScene={sceneMode} onSelectScene={handleSceneSelect} />

      <button
        type='button'
        onClick={() => setShowKnowledge((value) => !value)}
        className='pointer-events-auto absolute left-3 top-14 z-20 rounded-md border border-slate-700 bg-slate-900/88 px-2 py-1 text-[11px] font-medium text-slate-100 transition hover:border-amber-400 md:left-4 md:top-16'
      >
        {showKnowledge ? 'Hide Knowledge' : 'Show Knowledge'}
      </button>

      {showKnowledge && <MissionKnowledgePanel expanded={showKnowledge} onToggle={() => setShowKnowledge((value) => !value)} />}

      {sceneMode === 'moon' && (
        <MoonGamePanel
          active={moonGame.active}
          battery={moonGame.battery}
          score={moonGame.score}
          samplesTaken={moonGame.samplesTaken}
          selectedSensor={moonGame.selectedSensor}
          onSelectSensor={moonGame.setSelectedSensor}
          onStart={moonGame.start}
          onPause={moonGame.stop}
          onReset={moonGame.reset}
          onDeploy={moonGame.deploySensor}
          onCollect={moonGame.collectSample}
          onMove={moonGame.move}
          hazard={moonGame.hazard}
          objectives={moonGame.objectives}
          missionComplete={moonGame.missionComplete}
          eventFeed={moonGame.eventFeed}
          deployedSensors={moonGame.deployedSensors}
        />
      )}

      <ExperienceModesPanel />

      <div className='pointer-events-auto absolute bottom-16 right-3 z-20 w-[320px] rounded-xl border border-slate-700/80 bg-slate-950/82 p-3 text-slate-100 shadow-2xl backdrop-blur-xl md:bottom-20 md:right-4'>
        <p className='text-[11px] uppercase tracking-[0.2em] text-emerald-200'>Mission Voice Guide</p>
        {!narration.hasSpeech ? (
          <p className='mt-2 text-xs text-rose-300'>Speech synthesis is not available in this browser.</p>
        ) : (
          <>
            <div className='mt-2 flex items-center justify-between gap-2'>
              <button
                type='button'
                onClick={() => narration.setEnabled(!narration.enabled)}
                className='rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-slate-100 transition hover:border-emerald-400'
              >
                {narration.enabled ? 'Disable Voice' : 'Enable Voice'}
              </button>
              <span className='text-[11px] text-slate-300'>{narration.isSpeaking ? 'Speaking...' : 'Idle'}</span>
            </div>

            <div className='mt-2 grid grid-cols-3 gap-2'>
              <button
                type='button'
                onClick={narration.speakOverview}
                disabled={!narration.enabled}
                className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100 transition enabled:hover:border-emerald-400 disabled:cursor-not-allowed disabled:opacity-45'
              >
                Overview
              </button>
              <button
                type='button'
                onClick={narration.replay}
                disabled={!narration.enabled}
                className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100 transition enabled:hover:border-emerald-400 disabled:cursor-not-allowed disabled:opacity-45'
              >
                Replay
              </button>
              <button
                type='button'
                onClick={narration.stop}
                disabled={!narration.enabled}
                className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100 transition enabled:hover:border-rose-400 disabled:cursor-not-allowed disabled:opacity-45'
              >
                Stop
              </button>
            </div>

            <div className='mt-2 flex items-center justify-between gap-2'>
              <label className='text-[10px] uppercase tracking-[0.14em] text-slate-400'>Voice</label>
              <select
                className='w-[190px] rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100 focus:border-emerald-400 focus:outline-none'
                value={narration.voiceName}
                onChange={(event) => narration.setVoiceName(event.target.value)}
              >
                {narration.voices.map((voice) => (
                  <option key={voice.name} value={voice.name}>
                    {voice.name} ({voice.lang})
                  </option>
                ))}
              </select>
            </div>

            <div className='mt-2 flex items-center justify-between gap-2'>
              <label className='text-[10px] uppercase tracking-[0.14em] text-slate-400'>Rate</label>
              <input
                type='range'
                min={0.8}
                max={1.2}
                step={0.05}
                value={narration.rate}
                onChange={(event) => narration.setRate(Number(event.target.value))}
                className='w-[150px] accent-emerald-400'
              />
              <span className='w-8 text-right text-[11px] text-slate-300'>{narration.rate.toFixed(2)}x</span>
            </div>
          </>
        )}
      </div>

      {showDashboard ? (
        <div className='pointer-events-none absolute inset-0 grid grid-rows-[auto_1fr_auto] gap-2 p-2 sm:p-3 md:p-4'>
          <div className='pointer-events-auto w-fit rounded-xl border border-slate-700/70 bg-slate-950/76 px-3 py-2 backdrop-blur-xl'>
            <p className='text-[11px] uppercase tracking-[0.2em] text-cyan-200'>Orbit Scene</p>
            <p className='mt-1 text-sm font-semibold text-slate-100'>
              {missionStatus} · {cameraMode.toUpperCase()}
            </p>
            <p className='mt-1 text-xs text-slate-300'>
              {Math.round(phaseProgress * 100)}% · Alt {telemetry.altitudeKm.toFixed(0)} km · Vel {telemetry.velocityKmS.toFixed(2)} km/s
            </p>
            <div className='mt-2 flex items-center gap-2'>
              <label className='text-[10px] uppercase tracking-[0.14em] text-slate-400'>Phase</label>
              <select
                className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100 focus:border-cyan-400 focus:outline-none'
                value={Math.min(5, Math.max(1, currentPhaseId))}
                onChange={(event) => handleOrbitPhaseSelect(Number(event.target.value))}
              >
                {orbitPhaseOptions.map((phase) => (
                  <option key={phase.id} value={phase.id}>
                    {phase.label}
                  </option>
                ))}
              </select>
            </div>
            <div className='mt-2 flex items-center gap-2'>
              <label className='text-[10px] uppercase tracking-[0.14em] text-slate-400'>Camera</label>
              <select
                className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100 focus:border-cyan-400 focus:outline-none'
                value={cameraMode}
                onChange={(event) => setCameraMode(event.target.value as CameraMode)}
              >
                {orbitCameraOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div />

          <PlaybackBar
            isPlaying={isPlaying}
            speed={speed}
            cameraMode={cameraMode}
            onTogglePlayback={togglePlayback}
            onSetSpeed={setSpeed}
            onJump={jumpToPhase}
            onSetCameraMode={setCameraMode}
          />
        </div>
      ) : (
        <>
          <div className='absolute left-3 top-3 rounded-full border border-slate-700/70 bg-slate-950/70 px-3 py-1.5 text-xs uppercase tracking-[0.2em] text-slate-200 backdrop-blur-xl md:left-4 md:top-4'>
            {sceneMode === 'earth' ? 'Earth Launch Scene' : 'Moon Surface Scene'}
          </div>

          {showMoonPanel && (
            <div className='absolute right-3 top-3 w-[290px] rounded-xl border border-slate-700/80 bg-slate-950/80 p-3 text-slate-100 shadow-2xl backdrop-blur-xl md:right-4 md:top-4'>
              <p className='text-[11px] uppercase tracking-[0.2em] text-cyan-200'>Surface Ops Console</p>

              <div className='mt-2 flex items-center justify-between gap-2'>
                <label className='text-[10px] uppercase tracking-[0.14em] text-slate-400'>Switch Phase</label>
                <select
                  className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100 focus:border-cyan-400 focus:outline-none'
                  value={moonSurfacePhase}
                  onChange={(event) => setMoonSurfacePhase(event.target.value as MoonSurfacePhase)}
                >
                  <option value='init'>Initialization / Check-out</option>
                  <option value='ops'>Active Surface Operation</option>
                </select>
              </div>

              <div className='mt-2 flex items-center justify-between gap-2'>
                <label className='text-[10px] uppercase tracking-[0.14em] text-slate-400'>Camera Preset</label>
                <select
                  className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100 focus:border-cyan-400 focus:outline-none'
                  value={moonCameraPreset}
                  onChange={(event) => setMoonCameraPreset(event.target.value as MoonCameraPreset)}
                >
                  <option value='follow'>Follow Lander</option>
                  <option value='topdown'>Top-Down View</option>
                  <option value='free'>Free Orbit</option>
                </select>
              </div>

              <div className='mt-2 flex items-center justify-between gap-2'>
                <button
                  type='button'
                  onClick={() => setShowMoonInfo((previous) => !previous)}
                  className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-100 transition hover:border-cyan-400'
                >
                  {showMoonInfo ? 'Hide Information' : 'Toggle Information'}
                </button>
                <button
                  type='button'
                  onClick={() => setShowMoonGrid((previous) => !previous)}
                  className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-100 transition hover:border-cyan-400'
                >
                  {showMoonGrid ? 'Hide Grid' : 'Toggle Regolith Grid'}
                </button>
              </div>

              <div className='mt-3 rounded-md border border-slate-800 bg-black/25 px-2.5 py-2 text-[11px] text-slate-200'>
                <p>MISSION T+: {Math.floor(telemetry.missionElapsedSec)}s</p>
                <p>ALTITUDE: {moonAltitudeMeters.toFixed(1)}m</p>
                <p>VELOCITY: {moonVelocityMetersPerSecond.toFixed(1)}m/s</p>
                <p>ACTIVE PHASE: {moonSurfacePhase === 'ops' ? 'SURFACE OP' : 'CHECK-OUT'}</p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default App
