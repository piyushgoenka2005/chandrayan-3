import type { TelemetrySnapshot } from '../../models/mission'
import { formatClock, formatNumber } from '../../utils/format'

interface TelemetryPanelProps {
  telemetry: TelemetrySnapshot
}

const Tile = ({ label, value }: { label: string; value: string }) => {
  return (
    <div className='rounded-xl border border-slate-700/70 bg-slate-900/70 px-3 py-2 shadow-[0_16px_35px_-30px_rgba(34,211,238,0.65)]'>
      <p className='text-[11px] uppercase tracking-[0.2em] text-slate-400'>{label}</p>
      <p className='mt-1 font-display text-lg tracking-[0.06em] text-slate-100'>{value}</p>
    </div>
  )
}

export const TelemetryPanel = ({ telemetry }: TelemetryPanelProps) => {
  return (
    <aside className='hud-panel pointer-events-auto flex h-full flex-col p-3 sm:p-4'>
      <h2 className='hud-title'>Live Telemetry</h2>
      <div className='mt-3 grid grid-cols-1 gap-2 sm:mt-4'>
        <Tile label='Mission Clock' value={formatClock(telemetry.missionElapsedSec)} />
        <Tile label='Altitude' value={`${formatNumber(telemetry.altitudeKm, 1)} km`} />
        <Tile label='Velocity' value={`${formatNumber(telemetry.velocityKmS, 2)} km/s`} />
        <Tile label='Distance from Earth' value={`${formatNumber(telemetry.distanceFromEarthKm, 0)} km`} />
        <Tile label='Distance from Moon' value={`${formatNumber(telemetry.distanceFromMoonKm, 0)} km`} />
        <Tile label='Fuel Estimation' value={`${formatNumber(telemetry.fuelPercent, 1)} %`} />
      </div>
    </aside>
  )
}
