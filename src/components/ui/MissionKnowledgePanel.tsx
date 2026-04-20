import { missionBriefSections, missionResults, missionTimeline, payloadCards } from '../../models/missionContent'

interface MissionKnowledgePanelProps {
  expanded: boolean
  onToggle: () => void
}

export const MissionKnowledgePanel = ({ expanded, onToggle }: MissionKnowledgePanelProps) => {
  return (
    <aside className='pointer-events-auto absolute left-3 bottom-16 z-20 w-[360px] rounded-xl border border-slate-700/80 bg-slate-950/82 p-3 text-slate-100 shadow-2xl backdrop-blur-xl md:left-4 md:bottom-20'>
      <div className='flex items-center justify-between gap-2'>
        <p className='text-[11px] uppercase tracking-[0.2em] text-amber-200'>Mission Knowledge</p>
        <button
          type='button'
          onClick={onToggle}
          className='rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100 transition hover:border-amber-400'
        >
          {expanded ? 'Collapse' : 'Expand'}
        </button>
      </div>

      {expanded && (
        <div className='mt-2 max-h-[320px] space-y-3 overflow-y-auto pr-1 text-[11px] text-slate-200'>
          {missionBriefSections.map((section) => (
            <div key={section.title} className='rounded-md border border-slate-800 bg-black/20 p-2'>
              <p className='text-[10px] uppercase tracking-[0.14em] text-slate-300'>{section.title}</p>
              <ul className='mt-1 list-disc space-y-1 pl-4'>
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          ))}

          <div className='rounded-md border border-slate-800 bg-black/20 p-2'>
            <p className='text-[10px] uppercase tracking-[0.14em] text-slate-300'>Timeline</p>
            <div className='mt-1 space-y-1'>
              {missionTimeline.map((entry) => (
                <p key={entry.label}>
                  <span className='text-cyan-200'>{entry.label}</span> - {entry.dateUtc}: {entry.note}
                </p>
              ))}
            </div>
          </div>

          <div className='rounded-md border border-slate-800 bg-black/20 p-2'>
            <p className='text-[10px] uppercase tracking-[0.14em] text-slate-300'>Payloads</p>
            <div className='mt-1 space-y-1'>
              {payloadCards.map((payload) => (
                <p key={payload.code}>
                  <span className='text-emerald-200'>{payload.code}</span> ({payload.platform}): {payload.whatItDoes}
                </p>
              ))}
            </div>
          </div>

          <div className='rounded-md border border-slate-800 bg-black/20 p-2'>
            <p className='text-[10px] uppercase tracking-[0.14em] text-slate-300'>Observed Outcomes</p>
            <ul className='mt-1 list-disc space-y-1 pl-4'>
              {missionResults.map((result) => (
                <li key={result}>{result}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </aside>
  )
}
