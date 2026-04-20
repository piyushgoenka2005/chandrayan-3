import { missionPhases, speedPresets, type CameraMode } from '../../models/mission'

interface PlaybackBarProps {
  isPlaying: boolean
  speed: 1 | 10 | 100
  cameraMode: CameraMode
  onTogglePlayback: () => void
  onSetSpeed: (value: 1 | 10 | 100) => void
  onJump: (phaseId: number) => void
  onSetCameraMode: (mode: CameraMode) => void
}

const cameraModes: { id: CameraMode; label: string }[] = [
  { id: 'cinematic', label: 'Cinematic' },
  { id: 'follow', label: 'Follow Rocket' },
  { id: 'top-down', label: 'Top-Down Earth' },
  { id: 'free', label: 'Free-Look' },
]

export const PlaybackBar = ({
  isPlaying,
  speed,
  cameraMode,
  onTogglePlayback,
  onSetSpeed,
  onJump,
  onSetCameraMode,
}: PlaybackBarProps) => {
  return (
    <footer className='hud-panel pointer-events-auto px-4 py-3'>
      <div className='flex flex-wrap items-center gap-3'>
        <button
          type='button'
          onClick={onTogglePlayback}
          className='rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm font-semibold tracking-[0.08em] text-slate-100 transition hover:border-cyan-400'
        >
          {isPlaying ? 'PAUSE' : 'PLAY'}
        </button>

        <div className='flex items-center gap-2'>
          <p className='text-[11px] uppercase tracking-[0.18em] text-slate-400'>Speed</p>
          {speedPresets.map((preset) => (
            <button
              key={preset}
              type='button'
              onClick={() => onSetSpeed(preset)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                speed === preset
                  ? 'border-cyan-300/70 bg-cyan-400/20 text-cyan-100'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500'
              }`}
            >
              {preset}x
            </button>
          ))}
        </div>

        <div className='flex items-center gap-2'>
          <p className='text-[11px] uppercase tracking-[0.18em] text-slate-400'>Jump to phase</p>
          <select
            className='rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none'
            defaultValue=''
            onChange={(event) => {
              const value = Number(event.target.value)
              if (!Number.isNaN(value)) {
                onJump(value)
              }
              event.target.value = ''
            }}
          >
            <option value='' disabled>
              Select phase
            </option>
            {missionPhases.map((phase) => (
              <option key={phase.id} value={phase.id}>
                {phase.id + 1}. {phase.label}
              </option>
            ))}
          </select>
        </div>

        <div className='flex w-full flex-wrap items-center gap-2 lg:ml-auto lg:w-auto'>
          <p className='text-[11px] uppercase tracking-[0.18em] text-slate-400'>Camera</p>
          {cameraModes.map((mode) => (
            <button
              key={mode.id}
              type='button'
              onClick={() => onSetCameraMode(mode.id)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs transition ${
                cameraMode === mode.id
                  ? 'border-emerald-300/70 bg-emerald-400/20 text-emerald-100'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>
    </footer>
  )
}
