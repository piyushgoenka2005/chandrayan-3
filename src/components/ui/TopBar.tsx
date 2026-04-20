import { missionPhases, type MissionStatus } from '../../models/mission'

interface TopBarProps {
  currentPhaseId: number
  status: MissionStatus
}

const statusColor: Record<MissionStatus, string> = {
  ACTIVE: 'bg-emerald-400',
  CRITICAL: 'bg-amber-300',
  LANDED: 'bg-cyan-300',
}

export const TopBar = ({ currentPhaseId, status }: TopBarProps) => {
  return (
    <header className='hud-panel pointer-events-auto flex flex-col justify-between gap-3 px-4 py-3 md:flex-row md:items-center'>
      <div>
        <p className='font-display text-base tracking-[0.15em] text-slate-100 md:text-xl'>CHANDRAYAAN-3 MISSION SIMULATION</p>
        <p className='mt-1 text-xs uppercase tracking-[0.22em] text-slate-400'>ISRO Mission Control Visualization</p>
      </div>
      <div className='grid grid-cols-2 gap-2 md:flex md:items-center md:gap-4'>
        <div className='rounded-xl border border-slate-700/70 bg-slate-900/80 px-3 py-2'>
          <p className='text-[11px] uppercase tracking-[0.2em] text-slate-400'>Current Phase</p>
          <p className='mt-1 text-sm font-semibold text-slate-100'>{missionPhases[currentPhaseId].label}</p>
        </div>
        <div className='rounded-xl border border-slate-700/70 bg-slate-900/80 px-3 py-2 md:min-w-[140px]'>
          <p className='text-[11px] uppercase tracking-[0.2em] text-slate-400'>Status</p>
          <div className='mt-1 flex items-center gap-2'>
            <span className={`inline-block h-2.5 w-2.5 rounded-full ${statusColor[status]} shadow-[0_0_18px_currentColor]`} />
            <span className='rounded-full border border-slate-600 bg-slate-950/60 px-2 py-0.5 text-xs font-semibold tracking-[0.1em] text-slate-100'>
              {status}
            </span>
          </div>
        </div>
      </div>
    </header>
  )
}
