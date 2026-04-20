import {
  EARTH_POSITION,
  EARTH_RADIUS_KM,
  EARTH_RADIUS_UNITS,
  MOON_POSITION,
  MOON_RADIUS_KM,
  MOON_RADIUS_UNITS,
  SOUTH_POLE_LAT,
  SOUTH_POLE_LON,
} from '../constants'

export interface CraftKinematics {
  position: [number, number, number]
  velocityDirection: [number, number, number]
  altitudeKm: number
  distanceFromEarthKm: number
  distanceFromMoonKm: number
}

const SRILAT = 13.7199
const SRILON = 80.2304

const clamp01 = (value: number) => Math.max(0, Math.min(1, value))

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

const mix3 = (
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

const length3 = (v: [number, number, number]) => Math.hypot(v[0], v[1], v[2])

const normalize3 = (v: [number, number, number]): [number, number, number] => {
  const len = length3(v)
  if (len < 1e-5) return [1, 0, 0]
  return [v[0] / len, v[1] / len, v[2] / len]
}

const subtract3 = (
  a: [number, number, number],
  b: [number, number, number],
): [number, number, number] => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

const latLonToCartesian = (
  radius: number,
  latDeg: number,
  lonDeg: number,
  center: [number, number, number] = [0, 0, 0],
): [number, number, number] => {
  const lat = (latDeg * Math.PI) / 180
  const lon = (lonDeg * Math.PI) / 180
  const x = center[0] + radius * Math.cos(lat) * Math.cos(lon)
  const y = center[1] + radius * Math.sin(lat)
  const z = center[2] + radius * Math.cos(lat) * Math.sin(lon)
  return [x, y, z]
}

interface OrbitalElements {
  semiMajorKm: number
  eccentricity: number
  inclinationRad: number
  argPeriapsisRad: number
  raanRad: number
}

const kmToUnits = EARTH_RADIUS_UNITS / EARTH_RADIUS_KM
const muEarth = 398600.4418

const phaseOrbitElements: Record<number, OrbitalElements> = {
  1: { semiMajorKm: 18400, eccentricity: 0.72, inclinationRad: 0.15, argPeriapsisRad: 0.1, raanRad: 0.18 },
  2: { semiMajorKm: 28600, eccentricity: 0.79, inclinationRad: 0.2, argPeriapsisRad: 0.84, raanRad: 0.42 },
  3: { semiMajorKm: 42600, eccentricity: 0.84, inclinationRad: 0.26, argPeriapsisRad: 1.45, raanRad: 0.74 },
  4: { semiMajorKm: 60800, eccentricity: 0.88, inclinationRad: 0.32, argPeriapsisRad: 2.08, raanRad: 1.06 },
  5: { semiMajorKm: 196000, eccentricity: 0.835, inclinationRad: 0.21, argPeriapsisRad: 0.03, raanRad: 0.04 },
}

const solveEccentricAnomaly = (meanAnomaly: number, eccentricity: number) => {
  let E = meanAnomaly
  for (let i = 0; i < 6; i += 1) {
    const f = E - eccentricity * Math.sin(E) - meanAnomaly
    const fp = 1 - eccentricity * Math.cos(E)
    E -= f / fp
  }
  return E
}

const sampleOrbitFromElements = (elements: OrbitalElements, progress: number): [number, number, number] => {
  const M = progress * Math.PI * 2
  const E = solveEccentricAnomaly(M, elements.eccentricity)
  const cosE = Math.cos(E)
  const sinE = Math.sin(E)

  const xOrbKm = elements.semiMajorKm * (cosE - elements.eccentricity)
  const zOrbKm = elements.semiMajorKm * Math.sqrt(1 - elements.eccentricity * elements.eccentricity) * sinE

  const xArg = xOrbKm * Math.cos(elements.argPeriapsisRad) - zOrbKm * Math.sin(elements.argPeriapsisRad)
  const zArg = xOrbKm * Math.sin(elements.argPeriapsisRad) + zOrbKm * Math.cos(elements.argPeriapsisRad)

  const yInc = zArg * Math.sin(elements.inclinationRad)
  const zInc = zArg * Math.cos(elements.inclinationRad)

  const xRaan = xArg * Math.cos(elements.raanRad) - zInc * Math.sin(elements.raanRad)
  const zRaan = xArg * Math.sin(elements.raanRad) + zInc * Math.cos(elements.raanRad)

  return [
    EARTH_POSITION[0] + xRaan * kmToUnits,
    EARTH_POSITION[1] + yInc * kmToUnits,
    EARTH_POSITION[2] + zRaan * kmToUnits,
  ]
}

const orbitalSpeedKmS = (elements: OrbitalElements, progress: number) => {
  const M = progress * Math.PI * 2
  const E = solveEccentricAnomaly(M, elements.eccentricity)
  const radiusKm = elements.semiMajorKm * (1 - elements.eccentricity * Math.cos(E))
  return Math.sqrt(muEarth * (2 / radiusKm - 1 / elements.semiMajorKm))
}

const lunarOrbitPoint = (theta: number, altitudeKm: number): [number, number, number] => {
  const radiusUnits = (MOON_RADIUS_KM + altitudeKm) * (MOON_RADIUS_UNITS / MOON_RADIUS_KM)
  return [
    MOON_POSITION[0] + radiusUnits * Math.cos(theta),
    MOON_POSITION[1] + radiusUnits * Math.sin(theta) * 0.32,
    MOON_POSITION[2] + radiusUnits * Math.sin(theta),
  ]
}

const launchStart = latLonToCartesian(EARTH_RADIUS_UNITS, SRILAT, SRILON)
const lunarSouthPole = latLonToCartesian(MOON_RADIUS_UNITS, SOUTH_POLE_LAT, SOUTH_POLE_LON, MOON_POSITION)
const lunarSurfaceNormal = normalize3(subtract3(lunarSouthPole, MOON_POSITION))
const landedTouchdown: [number, number, number] = [
  lunarSouthPole[0] + lunarSurfaceNormal[0] * 0.00003,
  lunarSouthPole[1] + lunarSurfaceNormal[1] * 0.00003,
  lunarSouthPole[2] + lunarSurfaceNormal[2] * 0.00003,
]

export const getCraftState = (phaseId: number, progressRaw: number): CraftKinematics => {
  const progress = clamp01(progressRaw)
  let position: [number, number, number]

  if (phaseId === 0) {
    const lift = Math.pow(progress, 1.3)
    position = [
      launchStart[0] + lift * 0.38,
      launchStart[1] + lift * 0.78,
      launchStart[2] + lift * 0.25,
    ]
  } else if (phaseId >= 1 && phaseId <= 5) {
    const elements = phaseOrbitElements[phaseId]
    position = sampleOrbitFromElements(elements, progress)
  } else if (phaseId === 6) {
    const orbiterPos = lunarOrbitPoint(progress * Math.PI * 0.9 + 1.7, 120)
    const separationOffset: [number, number, number] = [0.07 * progress, -0.04 * progress, 0.03 * progress]
    position = [
      orbiterPos[0] + separationOffset[0],
      orbiterPos[1] + separationOffset[1],
      orbiterPos[2] + separationOffset[2],
    ]
  } else if (phaseId === 7) {
    const highPoint = lunarOrbitPoint(Math.PI * 1.95, 120)
    const hoverPoint = mix3(highPoint, lunarSouthPole, progress)
    const brakingCurve = 1 - Math.pow(1 - progress, 2)
    position = mix3(highPoint, hoverPoint, brakingCurve)
  } else {
    position = landedTouchdown
  }

  const sampleDt = 0.01
  const nextProgress = clamp01(progress + sampleDt)
  const nextState: [number, number, number] = phaseId === 8
    ? position
    : getCraftStateApprox(phaseId, nextProgress)

  const velocityDirection = normalize3(subtract3(nextState, position))

  const earthDistUnits = length3(subtract3(position, EARTH_POSITION))
  const moonDistUnits = length3(subtract3(position, MOON_POSITION))

  const unitToKm = EARTH_RADIUS_KM / EARTH_RADIUS_UNITS
  const distanceFromEarthKm = earthDistUnits * unitToKm
  const distanceFromMoonKm = moonDistUnits * unitToKm

  const altitudeKm = phaseId >= 5
    ? Math.max(0, distanceFromMoonKm - MOON_RADIUS_KM)
    : Math.max(0, distanceFromEarthKm - EARTH_RADIUS_KM)

  return {
    position,
    velocityDirection,
    altitudeKm,
    distanceFromEarthKm,
    distanceFromMoonKm,
  }
}

const getCraftStateApprox = (phaseId: number, progress: number): [number, number, number] => {
  if (phaseId === 0) {
    const lift = Math.pow(progress, 1.3)
    return [
      launchStart[0] + lift * 0.38,
      launchStart[1] + lift * 0.78,
      launchStart[2] + lift * 0.25,
    ]
  }
  if (phaseId >= 1 && phaseId <= 5) {
    return sampleOrbitFromElements(phaseOrbitElements[phaseId], progress)
  }
  if (phaseId === 6) {
    const orbiterPos = lunarOrbitPoint(progress * Math.PI * 0.9 + 1.7, 120)
    return [
      orbiterPos[0] + 0.07 * progress,
      orbiterPos[1] - 0.04 * progress,
      orbiterPos[2] + 0.03 * progress,
    ]
  }
  if (phaseId === 7) {
    const highPoint = lunarOrbitPoint(Math.PI * 1.95, 120)
    const hoverPoint = mix3(highPoint, lunarSouthPole, progress)
    const brakingCurve = 1 - Math.pow(1 - progress, 2)
    return mix3(highPoint, hoverPoint, brakingCurve)
  }
  return lunarSouthPole
}

export const getVelocityKmS = (phaseId: number, progress: number): number => {
  if (phaseId === 0) return lerp(0.25, 7.8, progress)
  if (phaseId >= 1 && phaseId <= 5) {
    return orbitalSpeedKmS(phaseOrbitElements[phaseId], progress)
  }
  if (phaseId === 6) return lerp(1.1, 0.8, progress)
  if (phaseId === 7) return lerp(0.8, 0.03, progress)
  return 0
}

export const getFuelPercent = (phaseId: number, progress: number): number => {
  const phaseBurnFractions = [0.2, 0.08, 0.1, 0.11, 0.12, 0.16, 0.06, 0.12, 0.02]
  let consumed = 0

  for (let index = 0; index < phaseId; index += 1) {
    consumed += phaseBurnFractions[index]
  }

  consumed += phaseBurnFractions[phaseId] * progress
  return Math.max(4, (1 - consumed) * 100)
}

export const sampleTrajectoryPoints = (phaseId: number, sampleCount = 160): [number, number, number][] => {
  const points: [number, number, number][] = []
  for (let index = 0; index <= sampleCount; index += 1) {
    const progress = index / sampleCount
    points.push(getCraftState(phaseId, progress).position)
  }
  return points
}

export const getLandingTarget = () => lunarSouthPole
