import type { Workout, WorkoutStep } from './types.ts'

export type WorkoutRunStatus = 'idle' | 'running' | 'paused' | 'completed'

export interface WorkoutTimerState {
  workoutId: string
  status: WorkoutRunStatus
  stepIndex: number
  stepRemainingSeconds: number
  totalElapsedSeconds: number
}

export function createInitialWorkoutState(workout: Workout): WorkoutTimerState {
  const firstDuration = (workout.steps[0]?.durationMinutes ?? 1) * 60
  return {
    workoutId: workout.id,
    status: 'idle',
    stepIndex: 0,
    stepRemainingSeconds: firstDuration,
    totalElapsedSeconds: 0,
  }
}

export function startWorkoutState(state: WorkoutTimerState): WorkoutTimerState {
  if (state.status === 'completed') return state
  return { ...state, status: 'running' }
}

export function pauseWorkoutState(state: WorkoutTimerState): WorkoutTimerState {
  if (state.status !== 'running') return state
  return { ...state, status: 'paused' }
}

export function resumeWorkoutState(state: WorkoutTimerState): WorkoutTimerState {
  if (state.status !== 'paused') return state
  return { ...state, status: 'running' }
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
  let totalElapsedSeconds = state.totalElapsedSeconds + seconds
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
    },
    stepChanged,
    completed: false,
  }
}

export function skipToNextStep(
  state: WorkoutTimerState,
  workout: Workout
): WorkoutTimerState {
  if (state.status === 'completed') return state
  const nextIndex = state.stepIndex + 1
  if (nextIndex >= workout.steps.length) {
    return {
      ...state,
      status: 'completed',
      stepIndex: workout.steps.length - 1,
      stepRemainingSeconds: 0,
    }
  }
  return {
    ...state,
    stepIndex: nextIndex,
    stepRemainingSeconds: workout.steps[nextIndex].durationMinutes * 60,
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
