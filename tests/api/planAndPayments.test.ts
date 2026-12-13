import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatFriendlyDate,
  generateTrainingPlan,
  getAvailableRescheduleDates,
  getNextWorkout,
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
