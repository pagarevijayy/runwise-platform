export type RunningLevel = 'cant_run' | 'under_2k' | '2_5k' | '5k_plus'

export type GoalOption = 'first_5k' | '5k_continuous' | 'other'

export type PlanStatus = 'active' | 'completed' | 'paused'

export type StepType = 'walk' | 'run' | 'recover'

export interface WorkoutStep {
  id: string
  type: StepType
  label: string
  durationMinutes: number
  note?: string
}

export interface Workout {
  id: string
  planId: string
  weekNumber: number
  workoutNumber: number
  title: string
  durationMinutes: number
  steps: WorkoutStep[]
}

export interface TrainingPlan {
  id: string
  userId: string
  goal: '5K'
  runningLevel: RunningLevel
  status: PlanStatus
  currentWeek: number
  weeksTotal: number
  workouts: Workout[]
}

export type EffortRating = 'easy' | 'just_right' | 'hard'

export type DistanceUnit = 'km' | 'mi'

export type WeekdayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export interface ProgressEntry {
  id: string
  userId: string
  completedAt: string
  workoutId: string
  workoutTitle: string
  durationMinutes: number
  status: 'completed'
  effort?: EffortRating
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
