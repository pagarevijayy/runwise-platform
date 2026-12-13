export type RunningLevel = 'cant_run' | 'under_2k' | '2_5k' | '5k_plus'

export type GoalOption =
  | 'first_5k'
  | '5k_continuous'
  | 'faster_5k'
  | 'first_10k'
  | 'return_to_running'

export type PlanStatus = 'active' | 'completed' | 'paused'

export type StepType = 'walk' | 'run' | 'recover'

export type PaceZone = 'walk' | 'easy' | 'long' | 'steady' | 'tempo' | 'interval'

export type SessionType = 'easy' | 'quality' | 'long' | 'recovery' | 'race'

export type AdaptationMode = 'steady' | 'ease_off' | 'progress'

export interface PaceRange {
  minSecPerKm: number
  maxSecPerKm: number
}

export interface WorkoutStep {
  id: string
  type: StepType
  label: string
  durationMinutes: number
  zone?: PaceZone
  targetPaceRange?: PaceRange
  effortCue?: string
  note?: string
}

export interface WorkoutOverride {
  workoutId: string
  status: 'scheduled' | 'skipped'
  scheduledDate?: string
}

export interface Workout {
  id: string
  planId: string
  weekNumber: number
  workoutNumber: number
  title: string
  sessionType: SessionType
  coachWhy: string
  durationMinutes: number
  steps: WorkoutStep[]
  scheduledDate?: string
  isSkipped?: boolean
}

export interface TrainingPlan {
  id: string
  userId: string
  goal: GoalOption | '5K'
  planLabel: string
  runningLevel: RunningLevel
  daysPerWeek: 2 | 3 | 4
  startDate: string
  targetRaceDate?: string
  weeksToRace?: number
  adaptationMode: AdaptationMode
  coachAdjustment?: string
  status: PlanStatus
  currentWeek: number
  weeksTotal: number
  workouts: Workout[]
}

export type EffortRating = 'easy' | 'just_right' | 'hard'

export type DistanceUnit = 'km' | 'mi'

export type WeekdayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export interface RoutePoint {
  lat: number
  lng: number
}

export interface ProgressEntry {
  id: string
  userId: string
  completedAt: string
  workoutId: string
  workoutTitle: string
  durationMinutes: number
  status: 'completed'
  effort?: EffortRating
  distanceMeters?: number
  avgPaceSecPerKm?: number
  routePoints?: RoutePoint[]
}

export type PaymentProviderName = 'razorpay' | 'mock'

export type PaymentMethod = 'upi' | 'card' | 'netbanking'

export type PaymentStatus = 'created' | 'paid' | 'failed' | 'bypassed'

export interface PaymentOrder {
  orderId: string
  userId: string
  provider: PaymentProviderName
  method: PaymentMethod
  amountInr: number
  currency: 'INR'
  planTier: 'monthly_pro'
  status: PaymentStatus
  upiIntentUrl: string | null
  razorpayKeyId?: string
}

export interface PaymentFlags {
  enabled: boolean
  freeWorkoutsLimit: number
  provider: PaymentProviderName
  amountInr: number
}
