import { EARTH_MOON_DISTANCE_UNITS } from '../../utils/constants'

interface MiniMapProps {
  craftPosition: [number, number, number]
  currentPhaseId: number
}

export const MiniMap = ({ craftPosition, currentPhaseId }: MiniMapProps) => {
  const progressX = Math.max(0, Math.min(100, (craftPosition[0] / EARTH_MOON_DISTANCE_UNITS) * 100))

  return (
    <section className='hud-panel pointer-events-auto p-3'>
      <p className='hud-title'>Mission Corridor</p>
      <div className='mt-3 rounded-xl border border-cyan-300/20 bg-slate-950/70 p-3'>
        <div className='relative h-8'>
          <div className='absolute left-0 right-0 top-1/2 h-[2px] -translate-y-1/2 bg-gradient-to-r from-blue-400/80 via-cyan-200/60 to-slate-300/70' />
          <span className='absolute left-0 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-blue-300 shadow-[0_0_12px_rgba(125,211,252,0.8)]' />
          <span className='absolute right-0 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-slate-200 shadow-[0_0_12px_rgba(226,232,240,0.7)]' />
          <span
            className='absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full bg-emerald-300 shadow-[0_0_16px_rgba(110,231,183,0.9)]'
            style={{ left: `calc(${progressX}% - 6px)` }}
          />
        </div>

        <div className='mt-2 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-slate-400'>
          <span>Earth</span>
          <span>Moon</span>
        </div>
      </div>

      <p className='mt-3 text-[11px] uppercase tracking-[0.18em] text-slate-400'>
        Phase {currentPhaseId + 1} Position: {progressX.toFixed(1)}% to Moon
      </p>
    </section>
  )
}
