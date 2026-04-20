import { useEffect } from 'react'
import { useMissionStore } from '../store/missionStore'

export const useMissionClock = () => {
  const tick = useMissionStore((state) => state.tick)

  useEffect(() => {
    let frame = 0
    let previous = performance.now()

    const loop = (now: number) => {
      const deltaSec = Math.min((now - previous) / 1000, 0.2)
      previous = now
      tick(deltaSec)
      frame = requestAnimationFrame(loop)
    }

    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [tick])
}
