import { missionPhases } from '../../models/mission'

interface TimelinePanelProps {
  currentPhaseId: number
  phaseProgress: number
  onJump: (phaseId: number) => void
}

export const TimelinePanel = ({ currentPhaseId, phaseProgress, onJump }: TimelinePanelProps) => {
  return (
    <aside className='hud-panel pointer-events-auto flex h-full flex-col p-3 sm:p-4'>
      <h2 className='hud-title'>Mission Timeline</h2>
      <div className='mt-3 space-y-2 overflow-y-auto pr-1'>
        {missionPhases.map((phase) => {
          const isActive = phase.id === currentPhaseId
          const isCompleted = phase.id < currentPhaseId
          return (
            <button
              key={phase.id}
              type='button'
              onClick={() => onJump(phase.id)}
              className={`group w-full rounded-xl border px-3 py-2 text-left transition ${
                isActive
                  ? 'border-cyan-300/65 bg-cyan-400/16 shadow-[0_0_24px_-14px_rgba(34,211,238,0.85)]'
                  : isCompleted
                    ? 'border-emerald-300/35 bg-emerald-400/10 text-slate-200'
                    : 'border-slate-700/70 bg-slate-900/70 hover:border-slate-500'
              }`}
            >
              <p className='text-[11px] uppercase tracking-[0.2em] text-slate-400'>Phase {phase.id + 1}</p>
              <p className='mt-0.5 text-sm font-semibold text-slate-100 leading-tight'>{phase.label}</p>
              {isActive && (
                <div className='mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800'>
                  <div
                    className='h-full rounded-full bg-gradient-to-r from-cyan-300 to-blue-400 transition-[width]'
                    style={{ width: `${Math.max(3, Math.min(100, phaseProgress * 100))}%` }}
                  />
                </div>
              )}
            </button>
          )
        })}
      </div>
    </aside>
  )
}
