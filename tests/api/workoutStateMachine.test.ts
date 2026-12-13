import test from 'node:test'
import assert from 'node:assert/strict'
import { generateTrainingPlan } from '../../api/src/planGenerator.ts'
import {
  createInitialWorkoutState,
  getCurrentAndNextStep,
  pauseWorkoutState,
  resumeWorkoutState,
  skipToNextStep,
  startWorkoutState,
  syncWorkoutToNow,
  tickWorkoutState,
} from '../../api/src/workoutStateMachine.ts'

test('workout state machine progresses through steps and completes', () => {
  const plan = generateTrainingPlan('user-1', 'cant_run')
  const workout = plan.workouts[0]
  let state = createInitialWorkoutState(workout)

  assert.equal(state.status, 'idle')
  assert.equal(state.stepRemainingSeconds, 5 * 60)

  state = startWorkoutState(state)
  assert.equal(state.status, 'running')

  // Tick full 5 minutes of Warm-up Walk -> transitions to Easy Run (2 min)
  const firstTransition = tickWorkoutState(state, workout, 5 * 60)
  assert.equal(firstTransition.stepChanged, true)
  assert.equal(firstTransition.completed, false)
  assert.equal(firstTransition.state.stepIndex, 1)
  assert.equal(firstTransition.state.stepRemainingSeconds, 2 * 60)

  const { current, next } = getCurrentAndNextStep(firstTransition.state, workout)
  assert.equal(current?.label, 'Easy Run')
  assert.equal(next?.label, 'Walk')

  // Pause & resume preserve timing
  const paused = pauseWorkoutState(firstTransition.state)
  assert.equal(paused.status, 'paused')
  const tickedWhilePaused = tickWorkoutState(paused, workout, 30)
  assert.equal(tickedWhilePaused.state.stepRemainingSeconds, 2 * 60)

  const resumed = resumeWorkoutState(paused)
  assert.equal(resumed.status, 'running')

  // Tick remaining 15 minutes to complete the 20-minute workout
  const done = tickWorkoutState(resumed, workout, 15 * 60)
  assert.equal(done.completed, true)
  assert.equal(done.state.status, 'completed')
})

test('skipToNextStep advances to final step and completes on last skip', () => {
  const plan = generateTrainingPlan('user-1', 'cant_run')
  const workout = plan.workouts[0]
  let state = startWorkoutState(createInitialWorkoutState(workout))

  for (let i = 0; i < workout.steps.length - 1; i += 1) {
    state = skipToNextStep(state, workout)
    assert.equal(state.stepIndex, i + 1)
  }

  state = skipToNextStep(state, workout)
  assert.equal(state.status, 'completed')
})

test('syncWorkoutToNow catches up across multiple steps after background/lock screen', () => {
  const plan = generateTrainingPlan('user-1', 'cant_run')
  const workout = plan.workouts[0]
  const t0 = 1_700_000_000_000
  let state = startWorkoutState(createInitialWorkoutState(workout, t0), t0)

  // Sub-second tick does not advance seconds yet
  const subSec = syncWorkoutToNow(state, workout, t0 + 400)
  assert.equal(subSec.state.stepRemainingSeconds, 300)
  assert.equal(subSec.state.lastUpdatedMs, t0)

  // Screen locked for 7 minutes + 30 seconds (450s): skips 5m Warm-up Walk + 2m Easy Run -> 90s left in Walk
  const caughtUp = syncWorkoutToNow(subSec.state, workout, t0 + 450_000)
  assert.equal(caughtUp.stepChanged, true)
  assert.equal(caughtUp.completed, false)
  assert.equal(caughtUp.state.stepIndex, 2)
  assert.equal(caughtUp.state.stepRemainingSeconds, 90)
  assert.equal(caughtUp.state.totalElapsedSeconds, 450)

  // Paused duration does not advance timer
  const paused = pauseWorkoutState(caughtUp.state, t0 + 450_000)
  const afterPauseWait = syncWorkoutToNow(paused, workout, t0 + 900_000)
  assert.equal(afterPauseWait.state.stepRemainingSeconds, 90)

  const resumed = resumeWorkoutState(afterPauseWait.state, t0 + 900_000)
  const tenSecLater = syncWorkoutToNow(resumed, workout, t0 + 910_000)
  assert.equal(tenSecLater.state.stepRemainingSeconds, 80)
})
