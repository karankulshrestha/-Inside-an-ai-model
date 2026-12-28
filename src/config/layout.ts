import { STAGE_COUNT } from './stages'

/**
 * The fourteen stations stand on one big ring, because the lifecycle is a loop: the last station
 * (Continuous Improvement) sits next to the first (Data Collection).
 *
 * Station space: origin at the station, +Y up, +Z pointing outward toward the viewer.
 */
export const STATION_RADIUS = 168

export interface StationTransform {
  index: number
  angle: number
  pos: [number, number, number]
  rotY: number
}

const cache: StationTransform[] = []

export function stationAngle(i: number) {
  return -Math.PI / 2 + (i / STAGE_COUNT) * Math.PI * 2
}

export function stationTransform(i: number): StationTransform {
  if (!cache[i]) {
    const angle = stationAngle(i)
    cache[i] = {
      index: i,
      angle,
      pos: [Math.cos(angle) * STATION_RADIUS, 0, Math.sin(angle) * STATION_RADIUS],
      rotY: Math.PI / 2 - angle,
    }
  }
  return cache[i]
}

/** Convert a station-local point to world space. */
export function localToWorld(i: number, v: [number, number, number]): [number, number, number] {
  const { pos, rotY } = stationTransform(i)
  const c = Math.cos(rotY)
  const s = Math.sin(rotY)
  return [pos[0] + v[0] * c + v[2] * s, pos[1] + v[1], pos[2] - v[0] * s + v[2] * c]
}

/** Convert a station-local direction to world space (no translation). */
export function dirToWorld(i: number, v: [number, number, number]): [number, number, number] {
  const { rotY } = stationTransform(i)
  const c = Math.cos(rotY)
  const s = Math.sin(rotY)
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]
}
