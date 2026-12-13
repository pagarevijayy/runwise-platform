import type { DistanceUnit, PaceRange, RoutePoint } from './types.ts'

export interface GpsSample {
  latitude: number
  longitude: number
  accuracyMeters?: number | null
  timestampMs: number
}

export interface TimedRoutePoint extends RoutePoint {
  timestampMs: number
  cumulativeMeters: number
}

export interface GpsTrackState {
  totalMeters: number
  lastSample: GpsSample | null
  sampleCount: number
  routePoints: RoutePoint[]
  recentWindow: TimedRoutePoint[]
}

const EARTH_RADIUS_METERS = 6_371_000
const MAX_ACCEPTABLE_ACCURACY_METERS = 35
const MIN_STEP_METERS = 3
const MAX_RUNNING_SPEED_MPS = 10
const MAX_STORED_ROUTE_POINTS = 300
const ROLLING_WINDOW_MS = 30_000

export const INITIAL_GPS_STATE: GpsTrackState = {
  totalMeters: 0,
  lastSample: null,
  sampleCount: 0,
  routePoints: [],
  recentWindow: [],
}

export function haversineMeters(
  a: Pick<GpsSample, 'latitude' | 'longitude'>,
  b: Pick<GpsSample, 'latitude' | 'longitude'>
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.latitude - a.latitude)
  const dLon = toRad(b.longitude - a.longitude)
  const lat1 = toRad(a.latitude)
  const lat2 = toRad(b.latitude)

  const sinLat = Math.sin(dLat / 2)
  const sinLon = Math.sin(dLon / 2)
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)))
}

function downsamplePoints(points: RoutePoint[], maxPoints: number): RoutePoint[] {
  if (points.length <= maxPoints) return points
  const step = (points.length - 1) / (maxPoints - 1)
  const result: RoutePoint[] = []
  for (let i = 0; i < maxPoints - 1; i += 1) {
    result.push(points[Math.round(i * step)])
  }
  result.push(points[points.length - 1])
  return result
}

/**
 * Accumulates a GPS location fix while filtering indoor drift and impossible spikes.
 */
export function accumulateGpsSample(state: GpsTrackState, sample: GpsSample): GpsTrackState {
  if (
    sample.accuracyMeters !== undefined &&
    sample.accuracyMeters !== null &&
    sample.accuracyMeters > MAX_ACCEPTABLE_ACCURACY_METERS
  ) {
    return state
  }

  const nextPoint: RoutePoint = { lat: sample.latitude, lng: sample.longitude }

  if (!state.lastSample) {
    return {
      totalMeters: state.totalMeters,
      lastSample: sample,
      sampleCount: 1,
      routePoints: [nextPoint],
      recentWindow: [{ ...nextPoint, timestampMs: sample.timestampMs, cumulativeMeters: state.totalMeters }],
    }
  }

  const deltaMeters = haversineMeters(state.lastSample, sample)
  const deltaSec = Math.max(0, (sample.timestampMs - state.lastSample.timestampMs) / 1000)

  if (deltaMeters < MIN_STEP_METERS) {
    return state
  }

  if (deltaSec > 0 && deltaMeters / deltaSec > MAX_RUNNING_SPEED_MPS) {
    return state
  }

  const nextTotalMeters = state.totalMeters + deltaMeters
  const nextRoute = downsamplePoints(
    [...state.routePoints, nextPoint],
    MAX_STORED_ROUTE_POINTS
  )

  const cutoffMs = sample.timestampMs - ROLLING_WINDOW_MS
  const nextWindow = [
    ...state.recentWindow.filter((p) => p.timestampMs >= cutoffMs),
    { ...nextPoint, timestampMs: sample.timestampMs, cumulativeMeters: nextTotalMeters },
  ]

  return {
    totalMeters: nextTotalMeters,
    lastSample: sample,
    sampleCount: state.sampleCount + 1,
    routePoints: nextRoute,
    recentWindow: nextWindow,
  }
}

export function computeRollingPaceSecPerKm(state: GpsTrackState): number | undefined {
  if (state.recentWindow.length < 2) return undefined
  const first = state.recentWindow[0]
  const last = state.recentWindow[state.recentWindow.length - 1]
  const distMeters = last.cumulativeMeters - first.cumulativeMeters
  const elapsedSec = (last.timestampMs - first.timestampMs) / 1000
  if (distMeters < 25 || elapsedSec < 5) return undefined
  return Math.round(elapsedSec / (distMeters / 1000))
}

export function detectCrossedSplits(
  prevMeters: number,
  nextMeters: number,
  unit: DistanceUnit = 'km'
): number[] {
  const unitMeters = unit === 'mi' ? 1609.344 : 1000
  const prevCount = Math.floor(prevMeters / unitMeters)
  const nextCount = Math.floor(nextMeters / unitMeters)
  if (nextCount <= prevCount) return []
  const crossed: number[] = []
  for (let i = prevCount + 1; i <= nextCount; i += 1) {
    crossed.push(i)
  }
  return crossed
}

export type PaceGuidanceStatus = 'on_target' | 'too_fast' | 'too_slow'

export function evaluatePaceZoneGuidance(
  currentPaceSecPerKm: number | undefined,
  targetRange: PaceRange | undefined
): PaceGuidanceStatus | undefined {
  if (!currentPaceSecPerKm || !targetRange) return undefined
  const bufferSec = 8
  if (currentPaceSecPerKm < targetRange.minSecPerKm - bufferSec) return 'too_fast'
  if (currentPaceSecPerKm > targetRange.maxSecPerKm + bufferSec) return 'too_slow'
  return 'on_target'
}

export interface ProjectedRouteSvg {
  pointsAttr: string
  start?: { x: number; y: number }
  end?: { x: number; y: number }
}

/**
 * Projects GPS latitude/longitude points into aspect-accurate SVG coordinates.
 */
export function normalizeRouteToSvgPoints(
  points: RoutePoint[],
  width: number,
  height: number,
  padding = 10
): ProjectedRouteSvg {
  if (points.length < 2) return { pointsAttr: '' }

  const avgLat = points.reduce((sum, p) => sum + p.lat, 0) / points.length
  const cosLat = Math.max(0.1, Math.cos((avgLat * Math.PI) / 180))

  const projected = points.map((p) => ({ x: p.lng * cosLat, y: -p.lat }))
  const xs = projected.map((p) => p.x)
  const ys = projected.map((p) => p.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)

  const spanX = maxX - minX
  const spanY = maxY - minY
  const usableW = Math.max(1, width - padding * 2)
  const usableH = Math.max(1, height - padding * 2)
  const scale =
    spanX === 0 && spanY === 0
      ? 1
      : spanX === 0
      ? usableH / spanY
      : spanY === 0
      ? usableW / spanX
      : Math.min(usableW / spanX, usableH / spanY)

  const offsetX = padding + (usableW - spanX * scale) / 2
  const offsetY = padding + (usableH - spanY * scale) / 2

  const coords = projected.map((p) => ({
    x: Number((offsetX + (p.x - minX) * scale).toFixed(1)),
    y: Number((offsetY + (p.y - minY) * scale).toFixed(1)),
  }))

  return {
    pointsAttr: coords.map((c) => `${c.x},${c.y}`).join(' '),
    start: coords[0],
    end: coords[coords.length - 1],
  }
}

export function computeAvgPaceSecPerKm(
  totalMeters: number,
  elapsedSeconds: number
): number | undefined {
  if (totalMeters < 50 || elapsedSeconds <= 0) return undefined
  return Math.round(elapsedSeconds / (totalMeters / 1000))
}

export function formatDistance(meters: number, unit: DistanceUnit = 'km'): string {
  if (unit === 'mi') {
    const miles = meters / 1609.344
    return `${miles.toFixed(2)} mi`
  }
  const km = meters / 1000
  return `${km.toFixed(2)} km`
}

export function formatPace(secPerKm: number | undefined, unit: DistanceUnit = 'km'): string {
  if (!secPerKm || secPerKm <= 0) return `--:-- /${unit}`
  const adjustedSec = unit === 'mi' ? Math.round(secPerKm * 1.609344) : Math.round(secPerKm)
  const mins = Math.floor(adjustedSec / 60)
  const secs = adjustedSec % 60
  return `${mins}:${secs.toString().padStart(2, '0')} /${unit}`
}

/**
 * Generates a realistic ~1.8 km park loop via accumulateGpsSample for __DEV__ desk testing.
 */
export function buildDemoParkLoopGpsState(baseTimestampMs = Date.now()): GpsTrackState {
  const loopOffsets: Array<[number, number]> = [
    [0.0, 0.0],
    [0.0014, 0.0005],
    [0.0028, 0.0012],
    [0.0041, 0.0015],
    [0.0052, 0.0008],
    [0.0055, -0.0006],
    [0.0046, -0.0018],
    [0.0032, -0.0022],
    [0.0018, -0.0019],
    [0.0007, -0.001],
    [0.0001, -0.0002],
  ]

  let state = INITIAL_GPS_STATE
  loopOffsets.forEach(([dLat, dLng], idx) => {
    state = accumulateGpsSample(state, {
      latitude: 19.027 + dLat,
      longitude: 72.838 + dLng,
      accuracyMeters: 8,
      timestampMs: baseTimestampMs + idx * 60_000,
    })
  })
  return state
}
