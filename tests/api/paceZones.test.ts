import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ZONE_EFFORT_CUES,
  computeZonePaceRange,
  formatPaceRange,
  resolveBenchmark5kSeconds,
} from '../../api/src/paceZones.ts'

test('computeZonePaceRange derives accurate training zones from 5K benchmark', () => {
  // 25:00 5K -> 5:00/km (300 s/km)
  const interval = computeZonePaceRange('interval', 1500)
  const tempo = computeZonePaceRange('tempo', 1500)
  const easy = computeZonePaceRange('easy', 1500)
  const walk = computeZonePaceRange('walk', 1500)

  assert.ok(interval && tempo && easy)
  assert.equal(walk, undefined)
  assert.ok(interval.maxSecPerKm < tempo.minSecPerKm)
  assert.ok(tempo.maxSecPerKm < easy.minSecPerKm)
  assert.equal(formatPaceRange(easy, 'km'), '6:00–6:39 /km')
  assert.ok(formatPaceRange(easy, 'mi')?.endsWith('/mi'))
})

test('resolveBenchmark5kSeconds infers conservatively from GPS runs and stays honest without data', () => {
  assert.equal(resolveBenchmark5kSeconds(undefined, [], 'cant_run'), undefined)
  assert.equal(resolveBenchmark5kSeconds(1800, [], 'cant_run'), 1800)

  const inferred = resolveBenchmark5kSeconds(undefined, [
    {
      id: 'p1',
      userId: 'u1',
      completedAt: '2026-12-10T06:00:00Z',
      workoutId: 'w1',
      workoutTitle: 'Run',
      durationMinutes: 25,
      status: 'completed',
      distanceMeters: 2500,
      avgPaceSecPerKm: 345, // 5:45/km -> ~5:00/km race pace -> 1500s
    },
  ])
  assert.equal(inferred, 1500)
  assert.ok(ZONE_EFFORT_CUES.easy.length > 5)
})
