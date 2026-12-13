import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildWeeklyVolumeBars,
  formatFriendlyDate,
  generateTrainingPlan,
  getAvailableRescheduleDates,
  getMonthCalendarCells,
  getNextWorkout,
  getPlanMonths,
  getWeekCalendarStrip,
} from '../../api/src/planGenerator.ts'
import {
  DEFAULT_PAYMENT_FLAGS,
  MockUpiAdapter,
  isWorkoutPaywalled,
} from '../../api/src/payments.ts'

test('generateTrainingPlan creates 24 workouts across 8 weeks', () => {
  const plan = generateTrainingPlan('user-1', 'cant_run')
  assert.equal(plan.goal, 'first_5k')
  assert.equal(plan.weeksTotal, 8)
  assert.equal(plan.currentWeek, 1)
  assert.equal(plan.workouts.length, 24)
  assert.equal(plan.workouts[0].title, 'First Steps')
  assert.equal(plan.workouts[0].durationMinutes, 20)
})

test('generateTrainingPlan supports flexible daysPerWeek and multi-distance goals', () => {
  const plan2d = generateTrainingPlan('u1', 'cant_run', {
    goal: 'return_to_running',
    daysPerWeek: 2,
    preferredDays: ['wed', 'sun'],
    startDate: '2026-12-14',
  })
  assert.equal(plan2d.weeksTotal, 6)
  assert.equal(plan2d.workouts.length, 12)
  assert.equal(plan2d.workouts[0].scheduledDate, '2026-12-16')
  assert.equal(plan2d.workouts[1].scheduledDate, '2026-12-20')

  const plan10k = generateTrainingPlan('u2', '5k_plus', {
    goal: 'first_10k',
    daysPerWeek: 4,
    startDate: '2026-12-14',
  })
  assert.equal(plan10k.weeksTotal, 10)
  assert.equal(plan10k.workouts.length, 40)

  const faster5k = generateTrainingPlan('u3', '5k_plus', { goal: 'faster_5k' })
  assert.equal(faster5k.weeksTotal, 8)
  assert.equal(faster5k.workouts[0].title, 'Intervals')
})

test('reschedule and skip overrides control getNextWorkout order', () => {
  const plan = generateTrainingPlan('u1', 'cant_run', {
    startDate: '2026-12-14',
    preferredDays: ['tue', 'thu', 'sat'],
    overrides: {
      'plan-first_5k-v1-w1-d1': { workoutId: 'plan-first_5k-v1-w1-d1', status: 'skipped' },
      'plan-first_5k-v1-w1-d3': {
        workoutId: 'plan-first_5k-v1-w1-d3',
        status: 'scheduled',
        scheduledDate: '2026-12-15',
      },
    },
  })

  const next = getNextWorkout(plan, new Set())
  assert.equal(next?.id, 'plan-first_5k-v1-w1-d3')
  assert.equal(formatFriendlyDate('2026-12-15', '2026-12-15'), 'Today')
  assert.equal(getAvailableRescheduleDates('2026-12-15').length, 7)
})

test('generateTrainingPlan calibrates starting week by running level', () => {
  assert.equal(generateTrainingPlan('u1', 'cant_run').currentWeek, 1)
  assert.equal(generateTrainingPlan('u2', 'under_2k').currentWeek, 2)
  assert.equal(generateTrainingPlan('u3', '2_5k').currentWeek, 4)
  assert.equal(generateTrainingPlan('u4', '5k_plus').currentWeek, 6)
})

test('getNextWorkout skips completed workouts', () => {
  const plan = generateTrainingPlan('user-1', 'cant_run')
  const completed = new Set([plan.workouts[0].id])
  const next = getNextWorkout(plan, completed)
  assert.equal(next?.id, plan.workouts[1].id)
})

test('plug-and-play payments never paywall when disabled', () => {
  assert.equal(
    isWorkoutPaywalled(10, false, { ...DEFAULT_PAYMENT_FLAGS, enabled: false }),
    false
  )
})

test('plug-and-play payments paywall after free limit unless entitled', () => {
  const flags = { ...DEFAULT_PAYMENT_FLAGS, enabled: true, freeWorkoutsLimit: 2 }
  assert.equal(isWorkoutPaywalled(1, false, flags), false)
  assert.equal(isWorkoutPaywalled(2, false, flags), true)
  assert.equal(isWorkoutPaywalled(5, true, flags), false)
})

test('MockUpiAdapter generates INR UPI intent order and verifies', async () => {
  const adapter = new MockUpiAdapter(149)
  const order = await adapter.createOrder({ userId: 'user-1', method: 'upi' })
  assert.equal(order.amountInr, 149)
  assert.equal(order.currency, 'INR')
  assert.equal(order.method, 'upi')
  assert.ok(order.upiIntentUrl?.startsWith('upi://pay?'))

  const verify = await adapter.verifyPayment({ orderId: order.orderId, paymentId: 'pay_mock_1' })
  assert.equal(verify.verified, true)
})

test('periodized plan gives distinct daily stimuli, deload week, and race finale', () => {
  const plan = generateTrainingPlan('u1', 'cant_run', {
    goal: 'first_5k',
    daysPerWeek: 3,
    benchmark5kSeconds: 1800, // 30:00 5K
    startDate: '2026-12-14',
    targetRaceDate: '2027-02-08',
  })

  // Distinct Day 1 vs Day 2 vs Day 3 titles & session types
  assert.notEqual(plan.workouts[0].title, plan.workouts[1].title)
  assert.equal(plan.workouts[0].sessionType, 'easy')
  assert.equal(plan.workouts[1].sessionType, 'quality')
  assert.equal(plan.workouts[2].sessionType, 'long')

  // Benchmark attaches pace target to run steps
  const firstRunStep = plan.workouts[0].steps.find((st) => st.type === 'run')
  assert.ok(firstRunStep?.targetPaceRange)

  // Week 4 is recovery/deload and final workout is race
  const week4Day1 = plan.workouts.find((w) => w.weekNumber === 4 && w.workoutNumber === 1)
  assert.equal(week4Day1?.title, 'Recovery Base')
  const lastWorkout = plan.workouts[plan.workouts.length - 1]
  assert.equal(lastWorkout.sessionType, 'race')
  assert.ok((plan.weeksToRace ?? 0) >= 8)
})

test('closed-loop adaptation eases off after hard runs and progresses after easy runs', () => {
  const base = generateTrainingPlan('u1', 'cant_run', { goal: 'faster_5k' })
  const baseDur = base.workouts[0].durationMinutes

  const eased = generateTrainingPlan('u1', 'cant_run', {
    goal: 'faster_5k',
    progressLogs: [
      {
        id: '1',
        userId: 'u1',
        completedAt: '2026-12-12T06:00:00Z',
        workoutId: 'other-1',
        workoutTitle: 'Run 1',
        durationMinutes: 25,
        status: 'completed',
        effort: 'hard',
      },
      {
        id: '2',
        userId: 'u1',
        completedAt: '2026-12-10T06:00:00Z',
        workoutId: 'other-2',
        workoutTitle: 'Run 2',
        durationMinutes: 25,
        status: 'completed',
        effort: 'hard',
      },
    ],
  })
  assert.equal(eased.adaptationMode, 'ease_off')
  assert.ok(eased.coachAdjustment?.includes('15%'))
  assert.ok(eased.workouts[2].durationMinutes < base.workouts[2].durationMinutes)

  const progressed = generateTrainingPlan('u1', '5k_plus', {
    goal: 'faster_5k',
    benchmark5kSeconds: 1500,
    progressLogs: [1, 2, 3].map((n) => ({
      id: String(n),
      userId: 'u1',
      completedAt: `2026-12-1${n}T06:00:00Z`,
      workoutId: `other-${n}`,
      workoutTitle: `Run ${n}`,
      durationMinutes: 25,
      status: 'completed',
      effort: 'easy',
    })),
  })
  assert.equal(progressed.adaptationMode, 'progress')
  assert.ok(progressed.coachAdjustment?.includes('Easy'))
})

test('getWeekCalendarStrip and buildWeeklyVolumeBars summarize weekly activity', () => {
  const plan = generateTrainingPlan('u1', 'cant_run', {
    startDate: '2026-12-14', // Monday
    preferredDays: ['tue', 'thu', 'sat'],
  })
  const completed = new Set([plan.workouts[0].id])
  const strip = getWeekCalendarStrip(plan, completed, '2026-12-15')
  assert.equal(strip.length, 7)
  assert.equal(strip[1].isToday, true)
  assert.equal(strip[1].status, 'completed')
  assert.equal(strip[3].status, 'scheduled')

  const bars = buildWeeklyVolumeBars([
    {
      id: '1',
      userId: 'u1',
      completedAt: '2026-12-15T06:00:00Z',
      workoutId: 'w1',
      workoutTitle: 'First Steps',
      durationMinutes: 20,
      status: 'completed',
      distanceMeters: 2100,
    },
    {
      id: '2',
      userId: 'u1',
      completedAt: '2026-12-17T06:00:00Z',
      workoutId: 'w2',
      workoutTitle: 'Rhythm',
      durationMinutes: 24,
      status: 'completed',
      distanceMeters: 2600,
    },
  ])
  assert.equal(bars.length, 1)
  assert.equal(bars[0].totalMinutes, 44)
  assert.equal(bars[0].totalMeters, 4700)
})

test('getPlanMonths and getMonthCalendarCells align Monday-first grid with workout statuses', () => {
  const plan = generateTrainingPlan('u1', 'cant_run', {
    goal: 'first_5k',
    daysPerWeek: 3,
    preferredDays: ['tue', 'thu', 'sat'],
    startDate: '2026-12-14', // Monday
    targetRaceDate: '2027-02-06',
  })

  const months = getPlanMonths(plan)
  assert.ok(months.length >= 2)
  assert.equal(months[0].year, 2026)
  assert.equal(months[0].monthZeroIndexed, 11) // December

  const completed = new Set([plan.workouts[0].id]) // Dec 15 (Tue)
  const cells = getMonthCalendarCells(plan, completed, 2026, 11, '2026-12-17')
  // Dec 1, 2026 is Tuesday -> 1 leading Monday empty cell + 31 days = 32 cells
  assert.equal(cells[0].status, 'empty')
  assert.equal(cells.length, 32)

  const dec15 = cells.find((c) => c.isoDate === '2026-12-15')
  const dec17 = cells.find((c) => c.isoDate === '2026-12-17')
  assert.equal(dec15?.status, 'completed')
  assert.equal(dec17?.isToday, true)
  assert.equal(dec17?.status, 'quality')
})
