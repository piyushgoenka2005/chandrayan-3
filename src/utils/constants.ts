export const EARTH_RADIUS_KM = 6371
export const MOON_RADIUS_KM = 1737.4
export const EARTH_MOON_DISTANCE_KM = 384_400

export const SCENE_SCALE = 0.00003
export const EARTH_RADIUS_UNITS = EARTH_RADIUS_KM * SCENE_SCALE
export const MOON_RADIUS_UNITS = MOON_RADIUS_KM * SCENE_SCALE
export const EARTH_MOON_DISTANCE_UNITS = EARTH_MOON_DISTANCE_KM * SCENE_SCALE

export const EARTH_POSITION: [number, number, number] = [0, 0, 0]
export const MOON_POSITION: [number, number, number] = [EARTH_MOON_DISTANCE_UNITS, 0, 0]

export const SOUTH_POLE_LAT = -89.5
export const SOUTH_POLE_LON = 32

export const SUN_POSITION: [number, number, number] = [20, 14, -18]
