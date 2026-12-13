import AsyncStorage from '@react-native-async-storage/async-storage'
import { generateTrainingPlan, toIsoDate } from '../../../api/src/planGenerator.ts'
import type {
  DistanceUnit,
  EffortRating,
  GoalOption,
  ProgressEntry,
  RoutePoint,
  RunningLevel,
  WeekdayKey,
  WorkoutOverride,
} from '../../../api/src/types.ts'
import { supabase } from './supabase'

const STORAGE_KEY_PREFIX = 'runwise_app_state_v2_'

export interface UserSetup {
  userId: string
  email?: string
  name?: string
  runningLevel: RunningLevel
  goal: GoalOption
  appleWatch: boolean
  daysPerWeek: 2 | 3 | 4
  preferredDays: WeekdayKey[]
  voiceCues: boolean
  distanceUnit: DistanceUnit
  planStartDate: string
  benchmark5kSeconds?: number
  targetRaceDate?: string
}

export const DEFAULT_RUNNER_PREFS: Pick<
  UserSetup,
  'daysPerWeek' | 'preferredDays' | 'voiceCues' | 'distanceUnit' | 'planStartDate'
> = {
  daysPerWeek: 3,
  preferredDays: ['tue', 'thu', 'sat'],
  voiceCues: true,
  distanceUnit: 'km',
  planStartDate: toIsoDate(),
}

export interface PersistedAppState {
  setup: UserSetup | null
  progress: ProgressEntry[]
  overrides: Record<string, WorkoutOverride>
  hasActiveEntitlement: boolean
}

export const EMPTY_APP_STATE: PersistedAppState = {
  setup: null,
  progress: [],
  overrides: {},
  hasActiveEntitlement: false,
}

function getStorageKey(userId: string): string {
  return `${STORAGE_KEY_PREFIX}${userId}`
}

function normalizeSetup(raw: Partial<UserSetup> & { userId: string }): UserSetup {
  return {
    userId: raw.userId,
    email: raw.email,
    name: raw.name,
    runningLevel: raw.runningLevel ?? 'cant_run',
    goal: raw.goal ?? 'first_5k',
    appleWatch: Boolean(raw.appleWatch),
    daysPerWeek: raw.daysPerWeek === 2 || raw.daysPerWeek === 4 ? raw.daysPerWeek : 3,
    preferredDays:
      Array.isArray(raw.preferredDays) && raw.preferredDays.length > 0
        ? raw.preferredDays
        : DEFAULT_RUNNER_PREFS.preferredDays,
    voiceCues: raw.voiceCues ?? true,
    distanceUnit: raw.distanceUnit === 'mi' ? 'mi' : 'km',
    planStartDate: raw.planStartDate ?? toIsoDate(),
    benchmark5kSeconds:
      typeof raw.benchmark5kSeconds === 'number' ? raw.benchmark5kSeconds : undefined,
    targetRaceDate: raw.targetRaceDate || undefined,
  }
}

export async function loadLocalAppState(userId: string): Promise<PersistedAppState> {
  try {
    const raw = await AsyncStorage.getItem(getStorageKey(userId))
    if (!raw) return EMPTY_APP_STATE
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>
    return {
      setup: parsed.setup ? normalizeSetup(parsed.setup) : null,
      progress: Array.isArray(parsed.progress) ? parsed.progress : [],
      overrides: parsed.overrides && typeof parsed.overrides === 'object' ? parsed.overrides : {},
      hasActiveEntitlement: Boolean(parsed.hasActiveEntitlement),
    }
  } catch {
    return EMPTY_APP_STATE
  }
}

export async function saveLocalAppState(userId: string, state: PersistedAppState): Promise<void> {
  await AsyncStorage.setItem(getStorageKey(userId), JSON.stringify(state))
}

/**
 * Hydrates the authenticated user's profile, plan metadata, progress logs,
 * workout overrides, and entitlement from Supabase, falling back to local cache.
 */
export async function loadUserAppState(userId: string): Promise<PersistedAppState> {
  const cached = await loadLocalAppState(userId)
  if (!supabase) return cached

  try {
    const [profileRes, planRes, progressRes, overridesRes, entitlementRes] = await Promise.all([
      supabase
        .from('profiles')
        .select(
          'id, email, name, running_level, goal, apple_watch, days_per_week, preferred_days, voice_cues, distance_unit, benchmark_5k_seconds, target_race_date'
        )
        .eq('id', userId)
        .maybeSingle(),
      supabase
        .from('plans')
        .select('start_date')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('progress_logs')
        .select(
          'id, user_id, workout_id, workout_title, duration_minutes, status, effort, distance_meters, avg_pace_sec_per_km, route_points, completed_at'
        )
        .eq('user_id', userId)
        .order('completed_at', { ascending: false }),
      supabase
        .from('workout_overrides')
        .select('workout_id, status, scheduled_date')
        .eq('user_id', userId),
      supabase
        .from('entitlements')
        .select('status, valid_until')
        .eq('user_id', userId)
        .maybeSingle(),
    ])

    const setup: UserSetup | null = profileRes.data
      ? normalizeSetup({
          userId: profileRes.data.id,
          email: profileRes.data.email ?? undefined,
          name: profileRes.data.name ?? undefined,
          runningLevel: (profileRes.data.running_level as RunningLevel) ?? 'cant_run',
          goal: (profileRes.data.goal as GoalOption) ?? 'first_5k',
          appleWatch: Boolean(profileRes.data.apple_watch),
          daysPerWeek: profileRes.data.days_per_week as 2 | 3 | 4,
          preferredDays: profileRes.data.preferred_days as WeekdayKey[],
          voiceCues: profileRes.data.voice_cues ?? true,
          distanceUnit: (profileRes.data.distance_unit as DistanceUnit) ?? 'km',
          planStartDate: planRes.data?.start_date ?? cached.setup?.planStartDate ?? toIsoDate(),
          benchmark5kSeconds:
            typeof profileRes.data.benchmark_5k_seconds === 'number'
              ? profileRes.data.benchmark_5k_seconds
              : undefined,
          targetRaceDate: profileRes.data.target_race_date ?? undefined,
        })
      : cached.setup

    const progress: ProgressEntry[] = Array.isArray(progressRes.data)
      ? progressRes.data.map((row) => ({
          id: row.id,
          userId: row.user_id,
          workoutId: row.workout_id,
          workoutTitle: row.workout_title,
          durationMinutes: row.duration_minutes,
          status: 'completed',
          effort: (row.effort as EffortRating | null) ?? undefined,
          distanceMeters: typeof row.distance_meters === 'number' ? row.distance_meters : undefined,
          avgPaceSecPerKm:
            typeof row.avg_pace_sec_per_km === 'number' ? row.avg_pace_sec_per_km : undefined,
          routePoints: Array.isArray(row.route_points)
            ? (row.route_points as RoutePoint[])
            : undefined,
          completedAt: row.completed_at,
        }))
      : cached.progress

    const overrides: Record<string, WorkoutOverride> = Array.isArray(overridesRes.data)
      ? overridesRes.data.reduce<Record<string, WorkoutOverride>>((acc, row) => {
          acc[row.workout_id] = {
            workoutId: row.workout_id,
            status: row.status === 'skipped' ? 'skipped' : 'scheduled',
            scheduledDate: row.scheduled_date ?? undefined,
          }
          return acc
        }, {})
      : cached.overrides

    const entitlementValid =
      entitlementRes.data?.status === 'active' &&
      (!entitlementRes.data.valid_until ||
        new Date(entitlementRes.data.valid_until).getTime() > Date.now())

    const hydrated: PersistedAppState = {
      setup,
      progress,
      overrides,
      hasActiveEntitlement: Boolean(entitlementValid || cached.hasActiveEntitlement),
    }

    await saveLocalAppState(userId, hydrated)
    return hydrated
  } catch {
    return cached
  }
}

export async function saveUserProfileToRemote(setup: UserSetup): Promise<void> {
  if (!supabase) return

  await supabase.from('profiles').upsert({
    id: setup.userId,
    email: setup.email ?? null,
    name: setup.name ?? null,
    running_level: setup.runningLevel,
    goal: setup.goal,
    apple_watch: setup.appleWatch,
    days_per_week: setup.daysPerWeek,
    preferred_days: setup.preferredDays,
    voice_cues: setup.voiceCues,
    distance_unit: setup.distanceUnit,
    benchmark_5k_seconds: setup.benchmark5kSeconds ?? null,
    target_race_date: setup.targetRaceDate ?? null,
    updated_at: new Date().toISOString(),
  })

  const plan = generateTrainingPlan(setup.userId, setup.runningLevel, {
    planId: `plan-${setup.goal}-${setup.userId.slice(0, 8)}`,
    goal: setup.goal,
    daysPerWeek: setup.daysPerWeek,
    preferredDays: setup.preferredDays,
    startDate: setup.planStartDate,
    targetRaceDate: setup.targetRaceDate,
    benchmark5kSeconds: setup.benchmark5kSeconds,
  })

  await supabase.from('plans').upsert({
    id: plan.id,
    user_id: setup.userId,
    goal: plan.goal,
    running_level: plan.runningLevel,
    days_per_week: plan.daysPerWeek,
    start_date: plan.startDate,
    target_race_date: setup.targetRaceDate ?? null,
    status: plan.status,
    current_week: plan.currentWeek,
    weeks_total: plan.weeksTotal,
  })
}

export async function saveWorkoutOverrideToRemote(
  userId: string,
  override: WorkoutOverride
): Promise<void> {
  if (!supabase) return
  await supabase.from('workout_overrides').upsert(
    {
      user_id: userId,
      workout_id: override.workoutId,
      status: override.status,
      scheduled_date: override.scheduledDate ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,workout_id' }
  )
}

export async function deleteWorkoutOverrideFromRemote(
  userId: string,
  workoutId: string
): Promise<void> {
  if (!supabase) return
  await supabase
    .from('workout_overrides')
    .delete()
    .eq('user_id', userId)
    .eq('workout_id', workoutId)
}

export async function syncProgressToRemote(entry: ProgressEntry): Promise<void> {
  if (!supabase) return
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) return

  await supabase.from('progress_logs').insert({
    user_id: userData.user.id,
    workout_id: entry.workoutId,
    workout_title: entry.workoutTitle,
    duration_minutes: entry.durationMinutes,
    status: entry.status,
    effort: entry.effort ?? null,
    distance_meters: entry.distanceMeters ?? null,
    avg_pace_sec_per_km: entry.avgPaceSecPerKm ?? null,
    route_points: entry.routePoints ?? null,
    completed_at: entry.completedAt,
  })
}
