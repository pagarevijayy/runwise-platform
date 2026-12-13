import test from 'node:test'
import assert from 'node:assert/strict'
import {
  INITIAL_GPS_STATE,
  accumulateGpsSample,
  buildDemoParkLoopGpsState,
  computeAvgPaceSecPerKm,
  formatDistance,
  formatPace,
  haversineMeters,
  normalizeRouteToSvgPoints,
} from '../../api/src/gpsMetrics.ts'

test('haversineMeters computes realistic outdoor distance', () => {
  const dist = haversineMeters(
    { latitude: 19.076, longitude: 72.8777 },
    { latitude: 19.085, longitude: 72.8777 }
  )
  assert.ok(dist > 980 && dist < 1020)
})

test('accumulateGpsSample filters low-accuracy, micro-drift, and teleport spikes', () => {
  let state = INITIAL_GPS_STATE
  // Low accuracy fix ignored
  state = accumulateGpsSample(state, {
    latitude: 19.076,
    longitude: 72.8777,
    accuracyMeters: 80,
    timestampMs: 1000,
  })
  assert.equal(state.sampleCount, 0)

  // First valid fix
  state = accumulateGpsSample(state, {
    latitude: 19.076,
    longitude: 72.8777,
    accuracyMeters: 10,
    timestampMs: 2000,
  })
  assert.equal(state.sampleCount, 1)

  // Tiny 1m drift ignored
  state = accumulateGpsSample(state, {
    latitude: 19.076008,
    longitude: 72.8777,
    accuracyMeters: 10,
    timestampMs: 5000,
  })
  assert.equal(state.totalMeters, 0)

  // Realistic 100m jog in 35s accepted
  state = accumulateGpsSample(state, {
    latitude: 19.0769,
    longitude: 72.8777,
    accuracyMeters: 8,
    timestampMs: 37000,
  })
  assert.ok(state.totalMeters > 95 && state.totalMeters < 105)

  // Teleport 5km in 2s rejected
  const beforeSpike = state.totalMeters
  state = accumulateGpsSample(state, {
    latitude: 19.12,
    longitude: 72.8777,
    accuracyMeters: 10,
    timestampMs: 39000,
  })
  assert.equal(state.totalMeters, beforeSpike)
})

test('pace and distance formatting support km and mi', () => {
  assert.equal(formatDistance(1500, 'km'), '1.50 km')
  assert.equal(formatDistance(1609.344, 'mi'), '1.00 mi')

  const pace = computeAvgPaceSecPerKm(1000, 360)
  assert.equal(pace, 360)
  assert.equal(formatPace(pace, 'km'), '6:00 /km')
  assert.equal(formatPace(undefined, 'km'), '--:-- /km')
  assert.equal(computeAvgPaceSecPerKm(20, 30), undefined)
})

test('normalizeRouteToSvgPoints projects route points inside SVG bounds', () => {
  const empty = normalizeRouteToSvgPoints([{ lat: 19.076, lng: 72.8777 }], 200, 100)
  assert.equal(empty.pointsAttr, '')

  const svg = normalizeRouteToSvgPoints(
    [
      { lat: 19.076, lng: 72.877 },
      { lat: 19.078, lng: 72.879 },
      { lat: 19.08, lng: 72.878 },
    ],
    200,
    100,
    10
  )
  assert.ok(svg.pointsAttr.split(' ').length === 3)
  assert.ok(svg.start && svg.start.x >= 10 && svg.start.x <= 190)
  assert.ok(svg.end && svg.end.y >= 10 && svg.end.y <= 90)
})

test('buildDemoParkLoopGpsState creates a realistic multi-point loop for desk testing', () => {
  const demo = buildDemoParkLoopGpsState(1_700_000_000_000)
  assert.ok(demo.totalMeters > 1400 && demo.totalMeters < 2500)
  assert.equal(demo.routePoints.length, 11)
})
