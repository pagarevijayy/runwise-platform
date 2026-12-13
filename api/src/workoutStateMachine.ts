import type { Workout, WorkoutStep } from './types.ts'

export type WorkoutRunStatus = 'idle' | 'running' | 'paused' | 'completed'

export interface WorkoutTimerState {
  workoutId: string
  status: WorkoutRunStatus
  stepIndex: number
  stepRemainingSeconds: number
  totalElapsedSeconds: number
  lastUpdatedMs?: number
}

export function createInitialWorkoutState(
  workout: Workout,
  nowMs?: number
): WorkoutTimerState {
  const firstDuration = (workout.steps[0]?.durationMinutes ?? 1) * 60
  return {
    workoutId: workout.id,
    status: 'idle',
    stepIndex: 0,
    stepRemainingSeconds: firstDuration,
    totalElapsedSeconds: 0,
    lastUpdatedMs: nowMs,
  }
}

export function startWorkoutState(
  state: WorkoutTimerState,
  nowMs = Date.now()
): WorkoutTimerState {
  if (state.status === 'completed') return state
  return { ...state, status: 'running', lastUpdatedMs: nowMs }
}

export function pauseWorkoutState(
  state: WorkoutTimerState,
  nowMs = Date.now()
): WorkoutTimerState {
  if (state.status !== 'running') return state
  return { ...state, status: 'paused', lastUpdatedMs: nowMs }
}

export function resumeWorkoutState(
  state: WorkoutTimerState,
  nowMs = Date.now()
): WorkoutTimerState {
  if (state.status !== 'paused') return state
  return { ...state, status: 'running', lastUpdatedMs: nowMs }
}

export interface TickResult {
  state: WorkoutTimerState
  stepChanged: boolean
  completed: boolean
}

export function tickWorkoutState(
  state: WorkoutTimerState,
  workout: Workout,
  seconds = 1
): TickResult {
  if (state.status !== 'running' || seconds <= 0) {
    return { state, stepChanged: false, completed: state.status === 'completed' }
  }

  let stepIndex = state.stepIndex
  let remaining = state.stepRemainingSeconds - seconds
  const totalElapsedSeconds = state.totalElapsedSeconds + seconds
  let stepChanged = false

  while (remaining <= 0) {
    const nextIndex = stepIndex + 1
    if (nextIndex >= workout.steps.length) {
      return {
        state: {
          workoutId: state.workoutId,
          status: 'completed',
          stepIndex: workout.steps.length - 1,
          stepRemainingSeconds: 0,
          totalElapsedSeconds,
          lastUpdatedMs: state.lastUpdatedMs,
        },
        stepChanged: true,
        completed: true,
      }
    }
    stepIndex = nextIndex
    stepChanged = true
    remaining += workout.steps[stepIndex].durationMinutes * 60
  }

  return {
    state: {
      workoutId: state.workoutId,
      status: 'running',
      stepIndex,
      stepRemainingSeconds: remaining,
      totalElapsedSeconds,
      lastUpdatedMs: state.lastUpdatedMs,
    },
    stepChanged,
    completed: false,
  }
}

/**
 * Advances workout state based on wall-clock delta so lock-screen / background time
 * stays accurate to the second.
 */
export function syncWorkoutToNow(
  state: WorkoutTimerState,
  workout: Workout,
  nowMs = Date.now()
): TickResult {
  if (state.status !== 'running') {
    return { state, stepChanged: false, completed: state.status === 'completed' }
  }
  const anchor = state.lastUpdatedMs ?? nowMs
  const elapsedSeconds = Math.floor((nowMs - anchor) / 1000)
  if (elapsedSeconds <= 0) {
    return { state, stepChanged: false, completed: false }
  }
  const result = tickWorkoutState(state, workout, elapsedSeconds)
  return {
    ...result,
    state: {
      ...result.state,
      lastUpdatedMs: anchor + elapsedSeconds * 1000,
    },
  }
}

export function skipToNextStep(
  state: WorkoutTimerState,
  workout: Workout,
  nowMs = Date.now()
): WorkoutTimerState {
  if (state.status === 'completed') return state
  const nextIndex = state.stepIndex + 1
  if (nextIndex >= workout.steps.length) {
    return {
      ...state,
      status: 'completed',
      stepIndex: workout.steps.length - 1,
      stepRemainingSeconds: 0,
      lastUpdatedMs: nowMs,
    }
  }
  return {
    ...state,
    stepIndex: nextIndex,
    stepRemainingSeconds: workout.steps[nextIndex].durationMinutes * 60,
    lastUpdatedMs: nowMs,
  }
}

export function getCurrentAndNextStep(
  state: WorkoutTimerState,
  workout: Workout
): { current: WorkoutStep | null; next: WorkoutStep | null } {
  const current = workout.steps[state.stepIndex] ?? null
  const next = workout.steps[state.stepIndex + 1] ?? null
  return { current, next }
}
