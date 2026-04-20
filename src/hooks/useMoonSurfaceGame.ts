import { useCallback, useEffect, useMemo, useState } from 'react'
import type { SceneMode } from '../models/mission'

export type SensorType = 'temp' | 'plasma' | 'seismic' | 'chem'

export interface DeployedSensor {
  id: string
  type: SensorType
  x: number
  z: number
  reading: string
}

const initialRover = { x: 0, z: 0 }

const sensorLabels: Record<SensorType, string> = {
  temp: 'ChaSTE Dummy Probe',
  plasma: 'RAMBHA-LP Dummy Probe',
  seismic: 'ILSA Dummy Probe',
  chem: 'LIBS/APXS Dummy Probe',
}

const makeReading = (type: SensorType): string => {
  if (type === 'temp') return `${(318 + Math.random() * 34).toFixed(1)} K gradient sample`
  if (type === 'plasma') return `${Math.round(350 + Math.random() * 280)} e/cm3 plasma estimate`
  if (type === 'seismic') return `${(0.03 + Math.random() * 0.12).toFixed(3)} g local vibration envelope`
  return `${['S', 'Fe', 'Al', 'Si', 'Ca'][Math.floor(Math.random() * 5)]} trace confirmed`
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

export const useMoonSurfaceGame = (sceneMode: SceneMode) => {
  const [active, setActive] = useState(false)
  const [rover, setRover] = useState(initialRover)
  const [battery, setBattery] = useState(100)
  const [score, setScore] = useState(0)
  const [samplesTaken, setSamplesTaken] = useState(0)
  const [deployedSensors, setDeployedSensors] = useState<DeployedSensor[]>([])
  const [selectedSensor, setSelectedSensor] = useState<SensorType>('temp')
  const [eventFeed, setEventFeed] = useState<string[]>(['Surface gameplay console ready.'])

  const addEvent = useCallback((text: string) => {
    setEventFeed((prev) => [text, ...prev].slice(0, 6))
  }, [])

  const reset = useCallback(() => {
    setRover(initialRover)
    setBattery(100)
    setScore(0)
    setSamplesTaken(0)
    setDeployedSensors([])
    setSelectedSensor('temp')
    setEventFeed(['Surface gameplay reset complete.'])
  }, [])

  const start = useCallback(() => {
    setActive(true)
    reset()
    addEvent('Mission started: deploy sensors and gather 3 science samples.')
  }, [addEvent, reset])

  const stop = useCallback(() => {
    setActive(false)
    addEvent('Mission paused.')
  }, [addEvent])

  const move = useCallback(
    (dx: number, dz: number) => {
      if (!active || battery <= 0 || sceneMode !== 'moon') return

      setRover((prev) => {
        const next = {
          x: clamp(prev.x + dx, -0.18, 0.18),
          z: clamp(prev.z + dz, -0.18, 0.18),
        }
        return next
      })
      setBattery((prev) => clamp(prev - 0.5, 0, 100))
      setScore((prev) => prev + 2)
    },
    [active, battery, sceneMode],
  )

  const deploySensor = useCallback(() => {
    if (!active || battery <= 0 || sceneMode !== 'moon') return

    const existsNearby = deployedSensors.some((sensor) => Math.hypot(sensor.x - rover.x, sensor.z - rover.z) < 0.03)
    if (existsNearby) {
      addEvent('Deploy blocked: position already occupied by another probe.')
      return
    }

    const id = `${selectedSensor}-${Date.now()}`
    const reading = makeReading(selectedSensor)
    const sensor: DeployedSensor = { id, type: selectedSensor, x: rover.x, z: rover.z, reading }

    setDeployedSensors((prev) => [sensor, ...prev])
    setBattery((prev) => clamp(prev - 2.5, 0, 100))
    setScore((prev) => prev + 12)
    addEvent(`Deployed ${sensorLabels[selectedSensor]} at (${rover.x.toFixed(2)}, ${rover.z.toFixed(2)}).`)
  }, [active, addEvent, battery, deployedSensors, rover.x, rover.z, sceneMode, selectedSensor])

  const collectSample = useCallback(() => {
    if (!active || sceneMode !== 'moon') return

    const nearby = deployedSensors.find((sensor) => Math.hypot(sensor.x - rover.x, sensor.z - rover.z) < 0.05)
    if (!nearby) {
      addEvent('No sensor nearby. Move closer to a deployed probe to collect data.')
      return
    }

    setSamplesTaken((prev) => prev + 1)
    setScore((prev) => prev + 20)
    addEvent(`Sample logged from ${sensorLabels[nearby.type]}: ${nearby.reading}`)
  }, [active, addEvent, deployedSensors, rover.x, rover.z, sceneMode])

  const hazard = useMemo(() => {
    const inCraterBand = Math.abs(rover.x) > 0.14 && rover.z < -0.06
    const steepSlope = rover.z > 0.15
    if (inCraterBand) return 'Hazard: crater rim nearby, reduce speed.'
    if (steepSlope) return 'Hazard: slope risk, steer toward flatter regolith.'
    return 'Nominal terrain.'
  }, [rover.x, rover.z])

  const deployedTypes = useMemo(() => new Set(deployedSensors.map((sensor) => sensor.type)), [deployedSensors])

  const objectives = useMemo(
    () => ({
      mobility: Math.hypot(rover.x, rover.z) > 0.08,
      sensors: deployedTypes.size >= 3,
      science: samplesTaken >= 3,
    }),
    [deployedTypes.size, rover.x, rover.z, samplesTaken],
  )

  const missionComplete = objectives.mobility && objectives.sensors && objectives.science

  useEffect(() => {
    if (!active || sceneMode !== 'moon') return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'w' || event.key === 'ArrowUp') move(0, 0.012)
      if (event.key === 's' || event.key === 'ArrowDown') move(0, -0.012)
      if (event.key === 'a' || event.key === 'ArrowLeft') move(-0.012, 0)
      if (event.key === 'd' || event.key === 'ArrowRight') move(0.012, 0)
      if (event.key.toLowerCase() === 'e') deploySensor()
      if (event.key.toLowerCase() === 'q') collectSample()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active, collectSample, deploySensor, move, sceneMode])

  return {
    active,
    start,
    stop,
    reset,
    rover,
    battery,
    score,
    selectedSensor,
    setSelectedSensor,
    deployedSensors,
    samplesTaken,
    eventFeed,
    hazard,
    objectives,
    missionComplete,
    move,
    deploySensor,
    collectSample,
  }
}
