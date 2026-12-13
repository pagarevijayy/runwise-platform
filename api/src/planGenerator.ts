import {
  ZONE_EFFORT_CUES,
  computeZonePaceRange,
  resolveBenchmark5kSeconds,
} from './paceZones.ts'
import type {
  AdaptationMode,
  GoalOption,
  PaceZone,
  ProgressEntry,
  RunningLevel,
  SessionType,
  TrainingPlan,
  WeekdayKey,
  Workout,
  WorkoutOverride,
  WorkoutStep,
} from './types.ts'

type StepSpec = Omit<WorkoutStep, 'id' | 'targetPaceRange' | 'effortCue'> & {
  zone: PaceZone
}

interface DaySessionTemplate {
  title: string
  sessionType: SessionType
  coachWhy: string
  steps: StepSpec[]
}

interface WeekTemplate {
  week: number
  isDeload?: boolean
  days: [DaySessionTemplate, DaySessionTemplate, DaySessionTemplate]
}

interface PlanDefinition {
  label: string
  weeks: WeekTemplate[]
}

const s = (
  type: WorkoutStep['type'],
  label: string,
  durationMinutes: number,
  zone: PaceZone,
  note?: string
): StepSpec => ({ type, label, durationMinutes, zone, note })

function buildWalkRunWeek(
  week: number,
  titles: [string, string, string],
  runBlocks: [number[], number[], number[]],
  whys: [string, string, string],
  opts: { isDeload?: boolean; finalIsRace?: boolean } = {}
): WeekTemplate {
  const mkSteps = (runs: number[], walkRecover: number, zone: PaceZone): StepSpec[] => {
    const out: StepSpec[] = [s('walk', 'Warm-up Walk', 5, 'walk', 'Easy walking to wake up your legs.')]
    runs.forEach((mins, idx) => {
      out.push(
        s(
          'run',
          zone === 'steady' ? 'Steady Stride' : 'Easy Run',
          mins,
          zone,
          idx === 0 ? 'Relaxed cadence — stay conversational.' : undefined
        )
      )
      if (idx < runs.length - 1 && walkRecover > 0) {
        out.push(s('recover', 'Walk', walkRecover, 'walk', 'Catch your breath before the next effort.'))
      }
    })
    out.push(s('walk', 'Cooldown Walk', 5, 'walk', 'Bring your breathing down smoothly.'))
    return out
  }

  return {
    week,
    isDeload: opts.isDeload,
    days: [
      {
        title: titles[0],
        sessionType: 'easy',
        coachWhy: whys[0],
        steps: mkSteps(runBlocks[0], week <= 2 ? 2 : 1, 'easy'),
      },
      {
        title: titles[1],
        sessionType: 'quality',
        coachWhy: whys[1],
        steps: mkSteps(runBlocks[1], week <= 3 ? 2 : 1, week >= 5 ? 'steady' : 'easy'),
      },
      {
        title: titles[2],
        sessionType: opts.finalIsRace ? 'race' : 'long',
        coachWhy: whys[2],
        steps: mkSteps(runBlocks[2], week <= 3 ? 2 : 1, opts.finalIsRace ? 'steady' : 'long'),
      },
    ],
  }
}

const FIRST_5K_WEEKS: WeekTemplate[] = [
  buildWalkRunWeek(
    1,
    ['First Steps', 'Rhythm & Strides', 'Endurance Builder'],
    [[2, 2, 2], [2, 3, 2], [2, 3, 3, 2]],
    [
      'Introduce gentle run/walk intervals with zero pressure on pace.',
      'Slightly longer middle block teaches relaxed breathing.',
      'Build weekend time on feet while staying completely comfortable.',
    ]
  ),
  buildWalkRunWeek(
    2,
    ['Finding Rhythm', 'Steady Cadence', 'Weekend Stamina'],
    [[3, 3, 3], [3, 4, 3], [4, 4, 4]],
    [
      'Consolidate 3-minute easy run blocks cleanly.',
      'Practice holding light, quick steps through the middle rep.',
      'Extend total aerobic time on feet for joint adaptation.',
    ]
  ),
  buildWalkRunWeek(
    3,
    ['Getting Stronger', 'Bridge Intervals', 'Long Walk/Run'],
    [[4, 5, 6], [5, 5, 5], [6, 6, 5]],
    [
      'Step up run duration smoothly while keeping recovery walks.',
      'Hold consistent pacing across three balanced efforts.',
      'Longest cumulative run minutes so far — keep effort easy.',
    ]
  ),
  buildWalkRunWeek(
    4,
    ['Recovery Base', 'Light Strides', 'Easy Aerobic'],
    [[4, 4, 4], [5, 5], [6, 6]],
    [
      'Deload week: ~25% lighter load so tendons and shins adapt.',
      'Keep legs fresh with short, relaxed efforts.',
      'Finish recovery week feeling bouncy, not tired.',
    ],
    { isDeload: true }
  ),
  buildWalkRunWeek(
    5,
    ['Building Endurance', 'Continuous Bridge', 'Stamina Run'],
    [[10, 10], [12, 8], [14, 8]],
    [
      'Transition to two longer continuous blocks.',
      'Build mental comfort running past 10 minutes nonstop.',
      'Long aerobic stimulus — hold back early.',
    ]
  ),
  buildWalkRunWeek(
    6,
    ['Longer Blocks', 'Negative Split Focus', 'Peak Aerobic'],
    [[14, 10], [18, 5], [22]],
    [
      'Push continuous running close to 15 minutes.',
      'Finish the shorter second rep feeling strong.',
      'First 22-minute continuous run milestone.',
    ]
  ),
  buildWalkRunWeek(
    7,
    ['Continuous Run', 'Controlled Steady', 'Dress Rehearsal'],
    [[25], [20], [28]],
    [
      'Build confidence holding 25 minutes smoothly.',
      'Mid-week aerobic maintenance without fatigue.',
      'Peak endurance effort before race-week taper.',
    ]
  ),
  buildWalkRunWeek(
    8,
    ['Taper Shakeout', 'Sharpener', 'Your First 5K'],
    [[15], [12], [30]],
    [
      'Short shakeout to keep legs crisp during taper week.',
      'Brief light effort — save energy for goal day.',
      'Goal day: start relaxed and enjoy completing your first 5K.',
    ],
    { finalIsRace: true }
  ),
]

const RETURN_TO_RUNNING_WEEKS: WeekTemplate[] = [
  buildWalkRunWeek(
    1,
    ['Gentle Start', 'Cadence Check', 'Easy Time on Feet'],
    [[3, 3, 3], [4, 4], [5, 5]],
    [
      'Wake up running mechanics gently with plenty of walking.',
      'Focus on quiet footstrikes and relaxed posture.',
      'Gradual aerobic rebuild without soreness.',
    ]
  ),
  buildWalkRunWeek(
    2,
    ['Easy Rhythm', 'Aerobic Strides', 'Stamina Rebuild'],
    [[5, 5], [6, 6], [8, 6]],
    [
      'Two smooth 5-minute blocks at talk-test pace.',
      'Keep shoulders dropped and breathing rhythmic.',
      'Extend endurance smoothly.',
    ]
  ),
  buildWalkRunWeek(
    3,
    ['Steady Rebuild', 'Continuous 15', 'Weekend Endurance'],
    [[10, 8], [15], [18]],
    [
      'Step back into longer continuous running.',
      'First 15-minute nonstop rebuild run.',
      'Build aerobic durability cleanly.',
    ]
  ),
  buildWalkRunWeek(
    4,
    ['Recovery Flush', 'Easy Shakeout', 'Light Long Run'],
    [[10], [12], [15]],
    [
      'Planned deload week to absorb the first 3 weeks safely.',
      'Keep effort strictly easy.',
      'Stay fresh heading into the final two weeks.',
    ],
    { isDeload: true }
  ),
  buildWalkRunWeek(
    5,
    ['Flow State', 'Steady Rhythm', 'Long Aerobic'],
    [[20], [18], [24]],
    [
      '20 minutes continuous at comfortable aerobic effort.',
      'Controlled mid-week rhythm.',
      'Longest rebuild run of the block.',
    ]
  ),
  buildWalkRunWeek(
    6,
    ['Taper Easy', 'Pre-Goal Shakeout', 'Back in Stride 5K'],
    [[15], [12], [30]],
    [
      'Light legs to start taper week.',
      'Short tune-up before your 30-minute benchmark.',
      'You’re back — run smooth and finish smiling.',
    ],
    { finalIsRace: true }
  ),
]

const FASTER_5K_WEEKS: WeekTemplate[] = Array.from({ length: 8 }, (_, idx) => {
  const week = idx + 1
  const isDeload = week === 4
  const isFinal = week === 8
  const easyMins = isDeload ? 18 : isFinal ? 16 : 20 + Math.min(week, 5) * 2
  const fastMins = isDeload ? 2 : 2 + Math.floor(week / 3)
  const tempoMins = isDeload ? 6 : isFinal ? 8 : 8 + week
  const longMins = isDeload ? 24 : isFinal ? 25 : 28 + week * 2

  return {
    week,
    isDeload,
    days: [
      {
        title: isDeload ? 'Recovery Easy' : 'Intervals',
        sessionType: isDeload ? 'recovery' : 'quality',
        coachWhy: isDeload
          ? 'Deload week: lower speed stress so your legs bounce back faster.'
          : 'Controlled fast repeats raise top-end 5K speed without sprinting.',
        steps: isDeload
          ? [
              s('walk', 'Warm-up Walk', 5, 'walk'),
              s('run', 'Easy Run', easyMins, 'easy', 'Strictly relaxed recovery pace.'),
              s('walk', 'Cooldown Walk', 5, 'walk'),
            ]
          : [
              s('walk', 'Warm-up Walk', 5, 'walk'),
              s('run', 'Interval Effort', fastMins, 'interval', 'Quick turnover, tall posture.'),
              s('recover', 'Walk', 2, 'walk'),
              s('run', 'Interval Effort', fastMins, 'interval'),
              s('recover', 'Walk', 2, 'walk'),
              s('run', 'Interval Effort', fastMins, 'interval'),
              s('walk', 'Cooldown Walk', 5, 'walk'),
            ],
      },
      {
        title: isFinal ? 'Taper Tempo' : 'Tempo Run',
        sessionType: 'quality',
        coachWhy: 'Builds lactate clearance so goal 5K pace feels sustainable.',
        steps: [
          s('walk', 'Warm-up Walk', 5, 'walk'),
          s('run', 'Easy Run', 5, 'easy'),
          s('run', 'Tempo Effort', tempoMins, 'tempo', 'Comfortably hard — short phrases only.'),
          s('walk', 'Cooldown Walk', 5, 'walk'),
        ],
      },
      {
        title: isFinal ? '5K Time Trial' : isDeload ? 'Easy Long Run' : 'Long Easy Run',
        sessionType: isFinal ? 'race' : 'long',
        coachWhy: isFinal
          ? 'Goal day: start controlled for km 1 and finish strong.'
          : 'Aerobic stamina makes the last kilometer of a 5K feel lighter.',
        steps: [
          s('walk', 'Warm-up Walk', 5, 'walk'),
          s(
            'run',
            isFinal ? '5K Goal Run' : 'Long Easy Run',
            longMins,
            isFinal ? 'tempo' : 'long',
            isFinal ? 'Hold strong rhythm — trust your training.' : 'Keep pace relaxed for endurance.'
          ),
          s('walk', 'Cooldown Walk', 5, 'walk'),
        ],
      },
    ],
  }
})

const FIRST_10K_WEEKS: WeekTemplate[] = Array.from({ length: 10 }, (_, idx) => {
  const week = idx + 1
  const isDeload = week === 4 || week === 8
  const isFinal = week === 10
  const midRun = isDeload ? 20 : isFinal ? 18 : 22 + Math.min(week, 6) * 2
  const steadyMins = isDeload ? 6 : 8 + Math.floor(week / 2)
  const longRun = isDeload ? 30 : isFinal ? 60 : 30 + week * 3

  return {
    week,
    isDeload,
    days: [
      {
        title: isDeload ? 'Recovery Base' : 'Easy Aerobic',
        sessionType: isDeload ? 'recovery' : 'easy',
        coachWhy: isDeload
          ? 'Scheduled recovery week: cut volume ~20% to absorb endurance gains.'
          : 'Consistent easy kilometers build capillaries and tendon resilience.',
        steps: [
          s('walk', 'Warm-up Walk', 5, 'walk'),
          s('run', 'Easy Run', midRun, 'easy', 'Conversational pace throughout.'),
          s('walk', 'Cooldown Walk', 5, 'walk'),
        ],
      },
      {
        title: isFinal ? 'Taper Strides' : 'Progressive Run',
        sessionType: 'quality',
        coachWhy: 'Teaches your legs to close strongly when already slightly fatigued.',
        steps: [
          s('walk', 'Warm-up Walk', 5, 'walk'),
          s('run', 'Easy Run', isFinal ? 12 : 15, 'easy'),
          s('run', 'Steady Run', steadyMins, 'steady', 'Dial pace up smoothly in the second half.'),
          s('walk', 'Cooldown Walk', 5, 'walk'),
        ],
      },
      {
        title: isFinal ? 'Your First 10K' : isDeload ? 'Short Long Run' : 'Long Run',
        sessionType: isFinal ? 'race' : 'long',
        coachWhy: isFinal
          ? 'Goal day: start conservatively for the first 3 km and enjoy your 10K.'
          : 'Weekly endurance anchor to safely extend your comfortable distance.',
        steps: [
          s('walk', 'Warm-up Walk', 5, 'walk'),
          s(
            'run',
            isFinal ? '10K Goal Run' : 'Long Run',
            longRun,
            isFinal ? 'steady' : 'long',
            isFinal ? 'Steady pace all the way to 10K.' : 'Time on feet — keep it easy.'
          ),
          s('walk', 'Cooldown Walk', 5, 'walk'),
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
  const utcDay = dt.getUTCDay()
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

  const defaults = [1, 3, 5, 6]
  for (const d of defaults) {
    if (!sorted.includes(d)) sorted.push(d)
    if (sorted.length >= daysPerWeek) break
  }
  return sorted.sort((a, b) => a - b).slice(0, daysPerWeek)
}

export interface CoachingAdaptation {
  mode: AdaptationMode
  volumeFactor: number
  paceOffsetSecPerKm: number
  coachAdjustment?: string
}

/**
 * Evaluates recent effort check-ins and skipped workouts to adapt upcoming sessions.
 */
export function computeCoachingAdaptation(
  progressLogs: ProgressEntry[] = [],
  overrides: Record<string, WorkoutOverride> = {},
  goal: GoalOption = 'first_5k',
  runningLevel: RunningLevel = 'cant_run'
): CoachingAdaptation {
  const recentRuns = progressLogs.slice(0, 3)
  const hardCount = recentRuns.filter((r) => r.effort === 'hard').length
  const easyCount = recentRuns.filter((r) => r.effort === 'easy').length
  const skippedCount = Object.values(overrides).filter((o) => o.status === 'skipped').length

  if (hardCount >= 2 || skippedCount >= 2) {
    return {
      mode: 'ease_off',
      volumeFactor: 0.85,
      paceOffsetSecPerKm: 15,
      coachAdjustment:
        hardCount >= 2
          ? 'Dialed back upcoming run load ~15% based on your recent Hard check-ins so you recover strong.'
          : 'Kept upcoming load lighter after skipped sessions so you ease back in safely.',
    }
  }

  if (
    recentRuns.length >= 3 &&
    easyCount === 3 &&
    (goal === 'faster_5k' || goal === 'first_10k' || runningLevel !== 'cant_run')
  ) {
    return {
      mode: 'progress',
      volumeFactor: 1,
      paceOffsetSecPerKm: -10,
      coachAdjustment:
        'Your last 3 runs felt Easy — nudged pace targets slightly quicker.',
    }
  }

  return {
    mode: 'steady',
    volumeFactor: 1,
    paceOffsetSecPerKm: 0,
  }
}

function buildWorkout(
  planId: string,
  template: WeekTemplate,
  workoutNumber: number,
  scheduledDate: string,
  override: WorkoutOverride | undefined,
  benchmark5kSeconds: number | undefined,
  adaptation: CoachingAdaptation,
  isCompleted: boolean
): Workout {
  const id = `${planId}-w${template.week}-d${workoutNumber}`

  const session: DaySessionTemplate =
    workoutNumber === 4
      ? {
          title: 'Recovery Flush',
          sessionType: 'recovery',
          coachWhy: 'Gentle 4th-day shakeout adds aerobic volume with minimal fatigue.',
          steps: [
            s('walk', 'Warm-up Walk', 5, 'walk'),
            s('run', 'Easy Run', 12, 'easy', 'Super light — slower than you think.'),
            s('walk', 'Cooldown Walk', 5, 'walk'),
          ],
        }
      : template.days[workoutNumber - 1] ?? template.days[0]

  // Only scale upcoming uncompleted runs when ease_off adaptation is active
  const scaleRuns = !isCompleted && adaptation.volumeFactor < 1

  const steps: WorkoutStep[] = session.steps.map((step, index) => {
    const durationMinutes =
      scaleRuns && step.type === 'run'
        ? Math.max(1, Math.round(step.durationMinutes * adaptation.volumeFactor))
        : step.durationMinutes

    const targetPaceRange = computeZonePaceRange(
      step.zone,
      benchmark5kSeconds,
      adaptation.paceOffsetSecPerKm
    )

    return {
      id: `${id}-s${index + 1}`,
      type: step.type,
      label: step.label,
      durationMinutes,
      zone: step.zone,
      targetPaceRange,
      effortCue: ZONE_EFFORT_CUES[step.zone],
      note: step.note,
    }
  })

  const durationMinutes = steps.reduce((sum, step) => sum + step.durationMinutes, 0)

  return {
    id,
    planId,
    weekNumber: template.week,
    workoutNumber,
    title: session.title,
    sessionType: session.sessionType,
    coachWhy: session.coachWhy,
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
  targetRaceDate?: string
  benchmark5kSeconds?: number
  progressLogs?: ProgressEntry[]
  overrides?: Record<string, WorkoutOverride>
}

/**
 * Generates a periodized, pace-calibrated, adaptive training plan.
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
  const progressLogs = opts.progressLogs ?? []
  const completedIds = new Set(progressLogs.map((p) => p.workoutId))

  const benchmark5kSeconds = resolveBenchmark5kSeconds(
    opts.benchmark5kSeconds,
    progressLogs,
    runningLevel
  )
  const adaptation = computeCoachingAdaptation(progressLogs, overrides, goal, runningLevel)

  const weeksTotal = definition.weeks.length
  const rawStartWeek =
    goal === 'first_5k' || goal === '5k_continuous'
      ? STARTING_WEEK_BY_LEVEL[runningLevel] ?? 1
      : 1
  const currentWeek = Math.min(rawStartWeek, weeksTotal)

  const weekStartMonday = addDaysIso(startDate, -getMondayOffset(startDate))
  const weeklyOffsets = resolveWeeklyOffsets(daysPerWeek, preferredDays)

  let weeksToRace: number | undefined
  if (opts.targetRaceDate) {
    const startMs = Date.parse(`${startDate}T00:00:00Z`)
    const raceMs = Date.parse(`${opts.targetRaceDate}T00:00:00Z`)
    if (!Number.isNaN(startMs) && !Number.isNaN(raceMs) && raceMs >= startMs) {
      weeksToRace = Math.max(1, Math.ceil((raceMs - startMs) / (7 * 86_400_000)))
    }
  }

  const workouts: Workout[] = []
  for (const template of definition.weeks) {
    const relativeWeekIndex = Math.max(0, template.week - currentWeek)
    for (let day = 1; day <= daysPerWeek; day += 1) {
      const dayOffset = weeklyOffsets[day - 1] ?? (day - 1) * 2
      const scheduledDate = addDaysIso(weekStartMonday, relativeWeekIndex * 7 + dayOffset)
      const id = `${planId}-w${template.week}-d${day}`
      workouts.push(
        buildWorkout(
          planId,
          template,
          day,
          scheduledDate,
          overrides[id],
          benchmark5kSeconds,
          adaptation,
          completedIds.has(id)
        )
      )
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
    targetRaceDate: opts.targetRaceDate,
    weeksToRace,
    adaptationMode: adaptation.mode,
    coachAdjustment: adaptation.coachAdjustment,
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
    const [, m, d] = isoDate.split('-').map(Number)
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

export interface WeekStripDay {
  isoDate: string
  shortLabel: string
  dayNumber: number
  isToday: boolean
  status: 'completed' | 'scheduled' | 'skipped' | 'rest'
  workout?: Workout
}

/**
 * Builds the 7-day M..S calendar strip around the target date for the Today view.
 */
export function getWeekCalendarStrip(
  plan: TrainingPlan,
  completedIds: Set<string>,
  anchorIsoDate = toIsoDate()
): WeekStripDay[] {
  const shortLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
  const mondayIso = addDaysIso(anchorIsoDate, -getMondayOffset(anchorIsoDate))

  return Array.from({ length: 7 }, (_, idx) => {
    const isoDate = addDaysIso(mondayIso, idx)
    const dayNumber = Number(isoDate.split('-')[2])
    const dayWorkouts = plan.workouts.filter((w) => w.scheduledDate === isoDate)
    const primary = dayWorkouts[0]

    let status: WeekStripDay['status'] = 'rest'
    if (primary) {
      if (completedIds.has(primary.id)) status = 'completed'
      else if (primary.isSkipped) status = 'skipped'
      else status = 'scheduled'
    }

    return {
      isoDate,
      shortLabel: shortLabels[idx],
      dayNumber,
      isToday: isoDate === anchorIsoDate,
      status,
      workout: primary,
    }
  })
}

export interface WeeklyVolumeBar {
  weekStartIso: string
  label: string
  totalMinutes: number
  totalMeters: number
  runCount: number
}

/**
 * Aggregates completed runs into weekly volume bars (up to last 5 active weeks).
 */
export function buildWeeklyVolumeBars(entries: ProgressEntry[]): WeeklyVolumeBar[] {
  if (entries.length === 0) return []
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const buckets = new Map<string, WeeklyVolumeBar>()

  for (const entry of entries) {
    const dt = new Date(entry.completedAt)
    if (Number.isNaN(dt.getTime())) continue
    const iso = toIsoDate(dt)
    const mondayIso = addDaysIso(iso, -getMondayOffset(iso))
    const existing = buckets.get(mondayIso)
    const [, m, d] = mondayIso.split('-').map(Number)
    const label = `${d} ${months[(m || 1) - 1]}`
    if (existing) {
      existing.totalMinutes += entry.durationMinutes
      existing.totalMeters += entry.distanceMeters ?? 0
      existing.runCount += 1
    } else {
      buckets.set(mondayIso, {
        weekStartIso: mondayIso,
        label,
        totalMinutes: entry.durationMinutes,
        totalMeters: entry.distanceMeters ?? 0,
        runCount: 1,
      })
    }
  }

  return Array.from(buckets.values())
    .sort((a, b) => a.weekStartIso.localeCompare(b.weekStartIso))
    .slice(-5)
}

export interface PlanMonthDescriptor {
  year: number
  monthZeroIndexed: number
  label: string
}

export interface MonthCalendarCell {
  key: string
  isoDate?: string
  dayOfMonth?: number
  isToday: boolean
  isTargetRaceDate: boolean
  status: 'empty' | 'completed' | 'scheduled' | 'quality' | 'race' | 'skipped' | 'rest'
  workout?: Workout
}

export function getPlanMonths(plan: TrainingPlan): PlanMonthDescriptor[] {
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ]
  const seen = new Map<string, PlanMonthDescriptor>()

  const addDate = (iso?: string) => {
    if (!iso) return
    const [y, m] = iso.split('-').map(Number)
    if (!y || !m) return
    const monthZeroIndexed = m - 1
    const key = `${y}-${String(m).padStart(2, '0')}`
    if (!seen.has(key)) {
      seen.set(key, {
        year: y,
        monthZeroIndexed,
        label: `${months[monthZeroIndexed]} ${y}`,
      })
    }
  }

  for (const w of plan.workouts) addDate(w.scheduledDate)
  addDate(plan.targetRaceDate)

  return Array.from(seen.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => v)
}

/**
 * Generates Monday-aligned 7-column calendar cells for a given month.
 */
export function getMonthCalendarCells(
  plan: TrainingPlan,
  completedIds: Set<string>,
  year: number,
  monthZeroIndexed: number,
  todayIso = toIsoDate()
): MonthCalendarCell[] {
  const firstDayIso = toIsoDate(new Date(Date.UTC(year, monthZeroIndexed, 1)))
  const leadingEmpty = getMondayOffset(firstDayIso)
  const daysInMonth = new Date(Date.UTC(year, monthZeroIndexed + 1, 0)).getUTCDate()

  const workoutsByDate = new Map<string, Workout[]>()
  for (const w of plan.workouts) {
    if (!w.scheduledDate) continue
    const existing = workoutsByDate.get(w.scheduledDate) ?? []
    existing.push(w)
    workoutsByDate.set(w.scheduledDate, existing)
  }

  const cells: MonthCalendarCell[] = []
  for (let i = 0; i < leadingEmpty; i += 1) {
    cells.push({
      key: `empty-${year}-${monthZeroIndexed}-${i}`,
      isToday: false,
      isTargetRaceDate: false,
      status: 'empty',
    })
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const isoDate = toIsoDate(new Date(Date.UTC(year, monthZeroIndexed, day)))
    const dayWorkouts = workoutsByDate.get(isoDate) ?? []
    const primary =
      dayWorkouts.find((w) => !completedIds.has(w.id) && !w.isSkipped) ?? dayWorkouts[0]
    const isTargetRaceDate = plan.targetRaceDate === isoDate

    let status: MonthCalendarCell['status'] = 'rest'
    if (primary) {
      if (completedIds.has(primary.id)) status = 'completed'
      else if (primary.isSkipped) status = 'skipped'
      else if (primary.sessionType === 'race' || isTargetRaceDate) status = 'race'
      else if (primary.sessionType === 'quality') status = 'quality'
      else status = 'scheduled'
    } else if (isTargetRaceDate) {
      status = 'race'
    }

    cells.push({
      key: isoDate,
      isoDate,
      dayOfMonth: day,
      isToday: isoDate === todayIso,
      isTargetRaceDate,
      status,
      workout: primary,
    })
  }

  return cells
}

export { ALL_WEEKDAYS_ORDERED }
