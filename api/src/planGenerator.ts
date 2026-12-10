import type { RunningLevel, TrainingPlan, Workout, WorkoutStep } from './types.ts'

interface WeekTemplate {
  week: number
  titlePrefix: string
  steps: Array<Omit<WorkoutStep, 'id'>>
}

const WEEK_TEMPLATES: WeekTemplate[] = [
  {
    week: 1,
    titlePrefix: 'First Steps',
    steps: [
      { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5, note: 'Easy walking to get moving.' },
      { type: 'run', label: 'Easy Run', durationMinutes: 2, note: 'Run at a comfortable, conversational pace.' },
      { type: 'recover', label: 'Walk', durationMinutes: 2, note: 'Recover and get ready for the next effort.' },
      { type: 'run', label: 'Easy Run', durationMinutes: 2, note: 'Comfortable pace — don’t push.' },
      { type: 'recover', label: 'Walk', durationMinutes: 2 },
      { type: 'run', label: 'Easy Run', durationMinutes: 2 },
      { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5, note: 'Bring your breathing back down and finish easy.' },
    ],
  },
  {
    week: 2,
    titlePrefix: 'Finding Rhythm',
    steps: [
      { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5, note: 'Relaxed start.' },
      { type: 'run', label: 'Easy Run', durationMinutes: 3, note: 'Keep shoulders loose.' },
      { type: 'recover', label: 'Walk', durationMinutes: 2 },
      { type: 'run', label: 'Easy Run', durationMinutes: 3 },
      { type: 'recover', label: 'Walk', durationMinutes: 2 },
      { type: 'run', label: 'Easy Run', durationMinutes: 3 },
      { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
    ],
  },
  {
    week: 3,
    titlePrefix: 'Getting Stronger',
    steps: [
      { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
      { type: 'run', label: 'Easy Run', durationMinutes: 4, note: 'Conversational pace.' },
      { type: 'recover', label: 'Walk', durationMinutes: 1 },
      { type: 'run', label: 'Easy Run', durationMinutes: 5 },
      { type: 'recover', label: 'Walk', durationMinutes: 1 },
      { type: 'run', label: 'Easy Run', durationMinutes: 6 },
      { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
    ],
  },
  {
    week: 4,
    titlePrefix: 'Steady Stride',
    steps: [
      { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
      { type: 'run', label: 'Easy Run', durationMinutes: 6, note: 'Breathe rhythmically.' },
      { type: 'recover', label: 'Walk', durationMinutes: 2 },
      { type: 'run', label: 'Easy Run', durationMinutes: 8 },
      { type: 'recover', label: 'Walk', durationMinutes: 2 },
      { type: 'run', label: 'Easy Run', durationMinutes: 6 },
      { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
    ],
  },
  {
    week: 5,
    titlePrefix: 'Building Endurance',
    steps: [
      { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
      { type: 'run', label: 'Easy Run', durationMinutes: 10, note: 'Keep the effort easy.' },
      { type: 'recover', label: 'Walk', durationMinutes: 2 },
      { type: 'run', label: 'Easy Run', durationMinutes: 10 },
      { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
    ],
  },
  {
    week: 6,
    titlePrefix: 'Longer Blocks',
    steps: [
      { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
      { type: 'run', label: 'Easy Run', durationMinutes: 14, note: 'Hold back early so you finish strong.' },
      { type: 'recover', label: 'Walk', durationMinutes: 2 },
      { type: 'run', label: 'Easy Run', durationMinutes: 10 },
      { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
    ],
  },
  {
    week: 7,
    titlePrefix: 'Continuous Run',
    steps: [
      { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
      { type: 'run', label: 'Easy Run', durationMinutes: 25, note: 'One steady, comfortable run.' },
      { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
    ],
  },
  {
    week: 8,
    titlePrefix: 'Your First 5K',
    steps: [
      { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
      { type: 'run', label: 'Easy Run', durationMinutes: 30, note: 'You built up to this. Enjoy every minute.' },
      { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
    ],
  },
]

const STARTING_WEEK_BY_LEVEL: Record<RunningLevel, number> = {
  cant_run: 1,
  under_2k: 2,
  '2_5k': 4,
  '5k_plus': 6,
}

function buildWorkout(
  planId: string,
  template: WeekTemplate,
  workoutNumber: number
): Workout {
  const id = `${planId}-w${template.week}-d${workoutNumber}`
  const steps: WorkoutStep[] = template.steps.map((step, index) => ({
    ...step,
    id: `${id}-s${index + 1}`,
  }))
  const durationMinutes = steps.reduce((sum, step) => sum + step.durationMinutes, 0)
  const title =
    workoutNumber === 1
      ? template.titlePrefix
      : `${template.titlePrefix} · Day ${workoutNumber}`

  return {
    id,
    planId,
    weekNumber: template.week,
    workoutNumber,
    title,
    durationMinutes,
    steps,
  }
}

/**
 * Generates a deterministic 8-week beginner 5K plan calibrated to starting ability.
 */
export function generateTrainingPlan(
  userId: string,
  runningLevel: RunningLevel,
  planId = 'plan-5k-v1'
): TrainingPlan {
  const startWeek = STARTING_WEEK_BY_LEVEL[runningLevel] ?? 1
  const workouts: Workout[] = []

  for (const template of WEEK_TEMPLATES) {
    for (let day = 1; day <= 3; day += 1) {
      workouts.push(buildWorkout(planId, template, day))
    }
  }

  return {
    id: planId,
    userId,
    goal: '5K',
    runningLevel,
    status: 'active',
    currentWeek: startWeek,
    weeksTotal: 8,
    workouts,
  }
}

export function getNextWorkout(
  plan: TrainingPlan,
  completedWorkoutIds: Set<string>
): Workout | null {
  const firstFromCurrentWeek = plan.workouts.find(
    (w) => w.weekNumber >= plan.currentWeek && !completedWorkoutIds.has(w.id)
  )
  if (firstFromCurrentWeek) return firstFromCurrentWeek
  return plan.workouts.find((w) => !completedWorkoutIds.has(w.id)) ?? null
}
