import { useEffect, useRef } from 'react'
import type { MissionLogEntry } from '../../models/mission'
import { formatClock } from '../../utils/format'

interface TelemetryLogProps {
  logs: MissionLogEntry[]
}

const levelClass: Record<MissionLogEntry['level'], string> = {
  INFO: 'text-slate-200',
  WARN: 'text-amber-300',
  SUCCESS: 'text-emerald-300',
}

export const TelemetryLog = ({ logs }: TelemetryLogProps) => {
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!listRef.current) return
    listRef.current.scrollTop = listRef.current.scrollHeight
  }, [logs])

  return (
    <section className='hud-panel pointer-events-auto mt-3 flex h-52 flex-col p-3'>
      <h3 className='hud-title'>Telemetry Logs</h3>
      <div ref={listRef} className='mt-2 space-y-1 overflow-y-auto pr-1 text-[12px] leading-relaxed'>
        {logs.map((log) => (
          <p key={log.id} className={`${levelClass[log.level]} border-l border-slate-700/70 pl-2`}>
            [{formatClock(log.timeSec)}] {log.text}
          </p>
        ))}
      </div>
    </section>
  )
}
