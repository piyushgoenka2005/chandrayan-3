import type { DeployedSensor, SensorType } from '../../hooks/useMoonSurfaceGame'

interface MoonGamePanelProps {
  active: boolean
  battery: number
  score: number
  samplesTaken: number
  selectedSensor: SensorType
  onSelectSensor: (value: SensorType) => void
  onStart: () => void
  onPause: () => void
  onReset: () => void
  onDeploy: () => void
  onCollect: () => void
  onMove: (dx: number, dz: number) => void
  hazard: string
  objectives: {
    mobility: boolean
    sensors: boolean
    science: boolean
  }
  missionComplete: boolean
  eventFeed: string[]
  deployedSensors: DeployedSensor[]
}

const sensorOptions: Array<{ id: SensorType; label: string }> = [
  { id: 'temp', label: 'Temp' },
  { id: 'plasma', label: 'Plasma' },
  { id: 'seismic', label: 'Seismic' },
  { id: 'chem', label: 'Chem' },
]

export const MoonGamePanel = ({
  active,
  battery,
  score,
  samplesTaken,
  selectedSensor,
  onSelectSensor,
  onStart,
  onPause,
  onReset,
  onDeploy,
  onCollect,
  onMove,
  hazard,
  objectives,
  missionComplete,
  eventFeed,
  deployedSensors,
}: MoonGamePanelProps) => {
  return (
    <aside className='pointer-events-auto absolute left-3 top-16 z-20 w-[300px] rounded-xl border border-slate-700/80 bg-slate-950/84 p-3 text-slate-100 shadow-2xl backdrop-blur-xl md:left-4 md:top-20'>
      <p className='text-[11px] uppercase tracking-[0.2em] text-lime-200'>Moon Surface Game</p>

      <div className='mt-2 grid grid-cols-2 gap-2 text-[11px]'>
        <p>Battery: {battery.toFixed(0)}%</p>
        <p>Score: {score}</p>
        <p>Sensors: {deployedSensors.length}</p>
        <p>Samples: {samplesTaken}</p>
      </div>

      <div className='mt-2 flex items-center justify-between gap-2'>
        <button
          type='button'
          onClick={active ? onPause : onStart}
          className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium transition hover:border-lime-400'
        >
          {active ? 'Pause Mission' : 'Start Mission'}
        </button>
        <button
          type='button'
          onClick={onReset}
          className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium transition hover:border-lime-400'
        >
          Reset
        </button>
      </div>

      <div className='mt-2 flex items-center justify-between gap-2'>
        <label className='text-[10px] uppercase tracking-[0.14em] text-slate-400'>Sensor</label>
        <select
          value={selectedSensor}
          onChange={(event) => onSelectSensor(event.target.value as SensorType)}
          className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100 focus:border-lime-400 focus:outline-none'
        >
          {sensorOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className='mt-2 grid grid-cols-2 gap-2'>
        <button
          type='button'
          onClick={onDeploy}
          className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] transition hover:border-lime-400'
        >
          Deploy Sensor (E)
        </button>
        <button
          type='button'
          onClick={onCollect}
          className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] transition hover:border-lime-400'
        >
          Collect Sample (Q)
        </button>
      </div>

      <div className='mt-2 rounded-md border border-slate-800 bg-black/25 p-2 text-[11px]'>
        <p className='text-slate-300'>{hazard}</p>
      </div>

      <div className='mt-2 grid grid-cols-3 gap-1'>
        <button
          type='button'
          onClick={() => onMove(0, 0.012)}
          className='col-start-2 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] transition hover:border-lime-400'
        >
          Up
        </button>
        <button
          type='button'
          onClick={() => onMove(-0.012, 0)}
          className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] transition hover:border-lime-400'
        >
          Left
        </button>
        <button
          type='button'
          onClick={() => onMove(0, -0.012)}
          className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] transition hover:border-lime-400'
        >
          Down
        </button>
        <button
          type='button'
          onClick={() => onMove(0.012, 0)}
          className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] transition hover:border-lime-400'
        >
          Right
        </button>
      </div>

      <div className='mt-2 rounded-md border border-slate-800 bg-black/25 p-2 text-[11px]'>
        <p className={objectives.mobility ? 'text-emerald-300' : 'text-slate-300'}>Mobility objective</p>
        <p className={objectives.sensors ? 'text-emerald-300' : 'text-slate-300'}>Deploy 3 sensor types</p>
        <p className={objectives.science ? 'text-emerald-300' : 'text-slate-300'}>Collect 3 samples</p>
        <p className={missionComplete ? 'mt-1 text-emerald-200' : 'mt-1 text-slate-400'}>
          {missionComplete ? 'Mission success: all objectives completed.' : 'Mission running: complete all objectives.'}
        </p>
      </div>

      <div className='mt-2 rounded-md border border-slate-800 bg-black/25 p-2 text-[10px] text-slate-300'>
        {eventFeed.map((event) => (
          <p key={event}>{event}</p>
        ))}
      </div>
    </aside>
  )
}
