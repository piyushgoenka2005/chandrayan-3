import type { SceneMode } from '../../models/mission'

interface SceneModeSwitcherProps {
  activeScene: SceneMode
  onSelectScene: (scene: SceneMode) => void
}

const options: Array<{ id: SceneMode; label: string }> = [
  { id: 'earth', label: 'Earth Launch' },
  { id: 'space', label: 'Orbit' },
  { id: 'moon', label: 'Moon Surface' },
]

export const SceneModeSwitcher = ({ activeScene, onSelectScene }: SceneModeSwitcherProps) => {
  return (
    <div className='hud-panel pointer-events-auto absolute right-3 top-3 z-30 rounded-xl px-2 py-2 md:right-4 md:top-4'>
      <p className='px-2 text-[10px] uppercase tracking-[0.2em] text-slate-400'>Scene</p>
      <div className='mt-1 flex items-center gap-1'>
        {options.map((option) => (
          <button
            key={option.id}
            type='button'
            onClick={() => onSelectScene(option.id)}
            className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] transition ${
              activeScene === option.id
                ? 'border-cyan-300/80 bg-cyan-400/20 text-cyan-100'
                : 'border-slate-700 bg-slate-900/80 text-slate-200 hover:border-slate-500'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
