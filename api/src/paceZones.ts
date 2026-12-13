import type {
  DistanceUnit,
  PaceRange,
  PaceZone,
  ProgressEntry,
  RunningLevel,
} from './types.ts'

const ZONE_MULTIPLIERS: Record<Exclude<PaceZone, 'walk'>, [number, number]> = {
  interval: [0.92, 0.99],
  tempo: [1.01, 1.08],
  steady: [1.09, 1.17],
  long: [1.18, 1.3],
  easy: [1.2, 1.33],
}

export const ZONE_EFFORT_CUES: Record<PaceZone, string> = {
  walk: 'Brisk, relaxed walk',
  easy: 'Conversational — full sentences',
  long: 'Relaxed stamina pace',
  steady: 'Controlled aerobic rhythm',
  tempo: 'Comfortably hard — short phrases only',
  interval: 'Fast controlled effort — stay smooth',
}

/**
 * Infers a realistic 5K benchmark (in seconds) either from explicit user input
 * or from recent GPS-tracked runs if available. Returns undefined for beginners
 * without benchmark/GPS data so we use honest talk-test cues instead of guessing.
 */
export function resolveBenchmark5kSeconds(
  explicit5kSeconds?: number,
  progressLogs: ProgressEntry[] = [],
  _runningLevel?: RunningLevel
): number | undefined {
  if (explicit5kSeconds && explicit5kSeconds >= 600 && explicit5kSeconds <= 5400) {
    return Math.round(explicit5kSeconds)
  }

  const recentPacedRun = progressLogs.find(
    (entry) =>
      typeof entry.avgPaceSecPerKm === 'number' &&
      entry.avgPaceSecPerKm >= 180 &&
      entry.avgPaceSecPerKm <= 720 &&
      (entry.distanceMeters ?? 0) >= 1000
  )

  if (recentPacedRun?.avgPaceSecPerKm) {
    // Training runs are typically ~15% slower than 5K race pace
    const inferred5k = Math.round((recentPacedRun.avgPaceSecPerKm / 1.15) * 5)
    return Math.min(5400, Math.max(600, inferred5k))
  }

  return undefined
}

export function computeZonePaceRange(
  zone: PaceZone,
  benchmark5kSeconds?: number,
  paceOffsetSecPerKm = 0
): PaceRange | undefined {
  if (zone === 'walk' || !benchmark5kSeconds) return undefined
  const base5kPaceSecPerKm = benchmark5kSeconds / 5
  const [lowMult, highMult] = ZONE_MULTIPLIERS[zone]
  return {
    minSecPerKm: Math.max(150, Math.round(base5kPaceSecPerKm * lowMult + paceOffsetSecPerKm)),
    maxSecPerKm: Math.max(180, Math.round(base5kPaceSecPerKm * highMult + paceOffsetSecPerKm)),
  }
}

export function formatPaceRange(
  range: PaceRange | undefined,
  unit: DistanceUnit = 'km'
): string | undefined {
  if (!range) return undefined
  const factor = unit === 'mi' ? 1.609344 : 1
  const fmt = (secPerKm: number) => {
    const adjusted = Math.round(secPerKm * factor)
    const mins = Math.floor(adjusted / 60)
    const secs = adjusted % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }
  return `${fmt(range.minSecPerKm)}–${fmt(range.maxSecPerKm)} /${unit}`
}
