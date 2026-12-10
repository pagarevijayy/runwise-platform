import test from 'node:test'
import assert from 'node:assert/strict'
import { generateTrainingPlan, getNextWorkout } from '../../api/src/planGenerator.ts'
import {
  DEFAULT_PAYMENT_FLAGS,
  MockUpiAdapter,
  isWorkoutPaywalled,
} from '../../api/src/payments.ts'

test('generateTrainingPlan creates 24 workouts across 8 weeks', () => {
  const plan = generateTrainingPlan('user-1', 'cant_run')
  assert.equal(plan.goal, '5K')
  assert.equal(plan.weeksTotal, 8)
  assert.equal(plan.currentWeek, 1)
  assert.equal(plan.workouts.length, 24)
  assert.equal(plan.workouts[0].title, 'First Steps')
  assert.equal(plan.workouts[0].durationMinutes, 20)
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
