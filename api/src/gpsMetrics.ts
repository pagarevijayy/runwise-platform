import type { DistanceUnit } from './types.ts'

export interface GpsSample {
  latitude: number
  longitude: number
  accuracyMeters?: number | null
  timestampMs: number
}

export interface GpsTrackState {
  totalMeters: number
  lastSample: GpsSample | null
  sampleCount: number
}

const EARTH_RADIUS_METERS = 6_371_000
const MAX_ACCEPTABLE_ACCURACY_METERS = 35
const MIN_STEP_METERS = 3
const MAX_RUNNING_SPEED_MPS = 10

export const INITIAL_GPS_STATE: GpsTrackState = {
  totalMeters: 0,
  lastSample: null,
  sampleCount: 0,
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

  if (!state.lastSample) {
    return {
      totalMeters: state.totalMeters,
      lastSample: sample,
      sampleCount: 1,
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

  return {
    totalMeters: state.totalMeters + deltaMeters,
    lastSample: sample,
    sampleCount: state.sampleCount + 1,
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
