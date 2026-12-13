import type {
  GoalOption,
  RunningLevel,
  TrainingPlan,
  WeekdayKey,
  Workout,
  WorkoutOverride,
  WorkoutStep,
} from './types.ts'

type StepSpec = Omit<WorkoutStep, 'id'>

interface WeekTemplate {
  week: number
  titlePrefix: string
  steps: StepSpec[]
  dayVariations?: Array<{ title: string; steps: StepSpec[] }>
}

interface PlanDefinition {
  label: string
  weeks: WeekTemplate[]
}

const FIRST_5K_WEEKS: WeekTemplate[] = [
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

const RETURN_TO_RUNNING_WEEKS: WeekTemplate[] = [1, 2, 3, 4, 5, 6].map((week) => {
  const runMins = [3, 5, 8, 12, 18, 25][week - 1]
  const intervals = week <= 3
  return {
    week,
    titlePrefix: ['Gentle Start', 'Easy Rhythm', 'Steady Rebuild', 'Confidence Run', 'Flow State', 'Back in Stride'][week - 1],
    steps: intervals
      ? [
          { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
          { type: 'run', label: 'Easy Run', durationMinutes: runMins, note: 'Stay relaxed and pain-free.' },
          { type: 'recover', label: 'Walk', durationMinutes: 2 },
          { type: 'run', label: 'Easy Run', durationMinutes: runMins },
          { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
        ]
      : [
          { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
          { type: 'run', label: 'Easy Run', durationMinutes: runMins, note: 'Smooth, comfortable effort.' },
          { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
        ],
  }
})

const FASTER_5K_WEEKS: WeekTemplate[] = Array.from({ length: 8 }, (_, idx) => {
  const week = idx + 1
  const easyMins = 20 + Math.min(week, 5) * 2
  const fastMins = 2 + Math.floor(week / 3)
  const tempoMins = 8 + week
  const longMins = 28 + week * 2
  return {
    week,
    titlePrefix: `Speed & Tempo · W${week}`,
    steps: [
      { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
      { type: 'run', label: 'Easy Run', durationMinutes: easyMins, note: 'Conversational aerobic base.' },
      { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
    ],
    dayVariations: [
      {
        title: 'Intervals',
        steps: [
          { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
          { type: 'run', label: 'Steady Stride', durationMinutes: fastMins, note: 'Controlled fast effort — not a sprint.' },
          { type: 'recover', label: 'Walk', durationMinutes: 2 },
          { type: 'run', label: 'Steady Stride', durationMinutes: fastMins },
          { type: 'recover', label: 'Walk', durationMinutes: 2 },
          { type: 'run', label: 'Steady Stride', durationMinutes: fastMins },
          { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
        ],
      },
      {
        title: 'Tempo Run',
        steps: [
          { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
          { type: 'run', label: 'Easy Run', durationMinutes: 5 },
          { type: 'run', label: 'Tempo Effort', durationMinutes: tempoMins, note: 'Comfortably hard — short sentences only.' },
          { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
        ],
      },
      {
        title: 'Long Easy Run',
        steps: [
          { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
          { type: 'run', label: 'Easy Run', durationMinutes: longMins, note: 'Keep pace easy to build stamina.' },
          { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
        ],
      },
    ],
  }
})

const FIRST_10K_WEEKS: WeekTemplate[] = Array.from({ length: 10 }, (_, idx) => {
  const week = idx + 1
  const midRun = 20 + Math.min(week, 6) * 2
  const longRun = 28 + week * 3
  return {
    week,
    titlePrefix: week === 10 ? '10K Finish' : `10K Base · W${week}`,
    steps: [
      { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
      { type: 'run', label: 'Easy Run', durationMinutes: midRun },
      { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
    ],
    dayVariations: [
      {
        title: 'Easy Aerobic',
        steps: [
          { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
          { type: 'run', label: 'Easy Run', durationMinutes: midRun, note: 'Relaxed conversational pace.' },
          { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
        ],
      },
      {
        title: 'Progressive Run',
        steps: [
          { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
          { type: 'run', label: 'Easy Run', durationMinutes: 15 },
          { type: 'run', label: 'Steady Run', durationMinutes: 8 + Math.floor(week / 2), note: 'Finish slightly stronger than you started.' },
          { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
        ],
      },
      {
        title: week === 10 ? 'Your First 10K' : 'Long Run',
        steps: [
          { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
          { type: 'run', label: 'Easy Run', durationMinutes: longRun, note: week === 10 ? 'Steady pace all the way to 10K.' : 'Time on feet — keep it easy.' },
          { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
        ],
      },
    ],
  }
})

const PLAN_CATALOG: Record<GoalOption, PlanDefinition> = {
  first_5k: { label: 'First 5K', weeks: FIRST_5K_WEEKS },
  '5k_continuous': { label: '5K Nonstop', weeks: FIRST_5K_WEEKS },
  return_to_running: { label: 'Return to Running', weeks: RETURN_TO_RUNNING_WEEKS },
  faster_5k: { label: 'Faster 5K', weeks: FASTER_5K_WEEKS },
  first_10k: { label: 'First 10K', weeks: FIRST_10K_WEEKS },
}

const STARTING_WEEK_BY_LEVEL: Record<RunningLevel, number> = {
  cant_run: 1,
  under_2k: 2,
  '2_5k': 4,
  '5k_plus': 6,
}

const WEEKDAY_INDEX: Record<WeekdayKey, number> = {
  mon: 0,
  tue: 1,
  wed: 2,
  thu: 3,
  fri: 4,
  sat: 5,
  sun: 6,
}

const ALL_WEEKDAYS_ORDERED: WeekdayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

export function toIsoDate(date = new Date()): string {
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, '0')
  const d = String(date.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + days))
  return toIsoDate(dt)
}

function getMondayOffset(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1))
  const utcDay = dt.getUTCDay() // 0 = Sun, 1 = Mon ... 6 = Sat
  return utcDay === 0 ? 6 : utcDay - 1
}

function resolveWeeklyOffsets(daysPerWeek: 2 | 3 | 4, preferredDays: WeekdayKey[]): number[] {
  const unique = Array.from(new Set(preferredDays))
  const sorted = unique
    .map((day) => WEEKDAY_INDEX[day])
    .filter((idx) => idx !== undefined)
    .sort((a, b) => a - b)

  if (sorted.length >= daysPerWeek) {
    return sorted.slice(0, daysPerWeek)
  }

  const defaults = [1, 3, 5, 6] // Tue, Thu, Sat, Sun
  for (const d of defaults) {
    if (!sorted.includes(d)) sorted.push(d)
    if (sorted.length >= daysPerWeek) break
  }
  return sorted.sort((a, b) => a - b).slice(0, daysPerWeek)
}

function buildWorkout(
  planId: string,
  template: WeekTemplate,
  workoutNumber: number,
  scheduledDate: string,
  override?: WorkoutOverride
): Workout {
  const id = `${planId}-w${template.week}-d${workoutNumber}`

  let title: string
  let rawSteps: StepSpec[]

  if (template.dayVariations && template.dayVariations[workoutNumber - 1]) {
    const variation = template.dayVariations[workoutNumber - 1]
    title = variation.title
    rawSteps = variation.steps
  } else if (workoutNumber === 4) {
    title = 'Recovery Easy Run'
    rawSteps = [
      { type: 'walk', label: 'Warm-up Walk', durationMinutes: 5 },
      { type: 'run', label: 'Easy Run', durationMinutes: 10, note: 'Extra gentle aerobic session.' },
      { type: 'walk', label: 'Cooldown Walk', durationMinutes: 5 },
    ]
  } else {
    title =
      workoutNumber === 1
        ? template.titlePrefix
        : `${template.titlePrefix} · Day ${workoutNumber}`
    rawSteps = template.steps
  }

  const steps: WorkoutStep[] = rawSteps.map((step, index) => ({
    ...step,
    id: `${id}-s${index + 1}`,
  }))
  const durationMinutes = steps.reduce((sum, step) => sum + step.durationMinutes, 0)

  return {
    id,
    planId,
    weekNumber: template.week,
    workoutNumber,
    title,
    durationMinutes,
    steps,
    scheduledDate: override?.scheduledDate ?? scheduledDate,
    isSkipped: override?.status === 'skipped',
  }
}

export interface PlanOptions {
  planId?: string
  goal?: GoalOption
  daysPerWeek?: 2 | 3 | 4
  preferredDays?: WeekdayKey[]
  startDate?: string
  overrides?: Record<string, WorkoutOverride>
}

/**
 * Generates a deterministic, calendar-aware training plan tailored to goal,
 * starting ability, preferred weekdays, and schedule overrides.
 */
export function generateTrainingPlan(
  userId: string,
  runningLevel: RunningLevel,
  planIdOrOptions: string | PlanOptions = 'plan-5k-v1'
): TrainingPlan {
  const opts: PlanOptions =
    typeof planIdOrOptions === 'string' ? { planId: planIdOrOptions } : planIdOrOptions

  const goal: GoalOption = opts.goal ?? 'first_5k'
  const definition = PLAN_CATALOG[goal] ?? PLAN_CATALOG.first_5k
  const planId = opts.planId ?? `plan-${goal}-v1`
  const daysPerWeek: 2 | 3 | 4 = opts.daysPerWeek ?? 3
  const preferredDays = opts.preferredDays ?? ['tue', 'thu', 'sat']
  const startDate = opts.startDate ?? toIsoDate()
  const overrides = opts.overrides ?? {}

  const weeksTotal = definition.weeks.length
  const rawStartWeek =
    goal === 'first_5k' || goal === '5k_continuous'
      ? STARTING_WEEK_BY_LEVEL[runningLevel] ?? 1
      : 1
  const currentWeek = Math.min(rawStartWeek, weeksTotal)

  const weekStartMonday = addDaysIso(startDate, -getMondayOffset(startDate))
  const weeklyOffsets = resolveWeeklyOffsets(daysPerWeek, preferredDays)

  const workouts: Workout[] = []
  for (const template of definition.weeks) {
    const relativeWeekIndex = Math.max(0, template.week - currentWeek)
    for (let day = 1; day <= daysPerWeek; day += 1) {
      const dayOffset = weeklyOffsets[day - 1] ?? (day - 1) * 2
      const scheduledDate = addDaysIso(weekStartMonday, relativeWeekIndex * 7 + dayOffset)
      const id = `${planId}-w${template.week}-d${day}`
      workouts.push(buildWorkout(planId, template, day, scheduledDate, overrides[id]))
    }
  }

  return {
    id: planId,
    userId,
    goal,
    planLabel: definition.label,
    runningLevel,
    daysPerWeek,
    startDate,
    status: 'active',
    currentWeek,
    weeksTotal,
    workouts,
  }
}

export function getNextWorkout(
  plan: TrainingPlan,
  completedWorkoutIds: Set<string>
): Workout | null {
  const remaining = plan.workouts.filter(
    (w) => w.weekNumber >= plan.currentWeek && !completedWorkoutIds.has(w.id) && !w.isSkipped
  )
  const pool =
    remaining.length > 0
      ? remaining
      : plan.workouts.filter((w) => !completedWorkoutIds.has(w.id) && !w.isSkipped)

  if (pool.length === 0) return null

  return [...pool].sort((a, b) =>
    (a.scheduledDate ?? '').localeCompare(b.scheduledDate ?? '')
  )[0]
}

export function getAvailableRescheduleDates(fromIsoDate = toIsoDate()): Array<{
  isoDate: string
  label: string
}> {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  return Array.from({ length: 7 }, (_, offset) => {
    const isoDate = addDaysIso(fromIsoDate, offset)
    const [y, m, d] = isoDate.split('-').map(Number)
    const dayName = dayNames[getMondayOffset(isoDate)]
    const monthLabel = months[(m || 1) - 1]
    const prefix = offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : dayName
    return {
      isoDate,
      label: `${prefix} · ${d} ${monthLabel}`,
    }
  })
}

export function formatFriendlyDate(isoDate?: string, todayIso = toIsoDate()): string {
  if (!isoDate) return ''
  if (isoDate === todayIso) return 'Today'
  if (isoDate === addDaysIso(todayIso, 1)) return 'Tomorrow'
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const [, m, d] = isoDate.split('-').map(Number)
  const dayName = dayNames[getMondayOffset(isoDate)]
  return `${dayName}, ${d} ${months[(m || 1) - 1]}`
}

export { ALL_WEEKDAYS_ORDERED }
