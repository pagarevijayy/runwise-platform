import AsyncStorage from '@react-native-async-storage/async-storage'
import { generateTrainingPlan } from '../../../api/src/planGenerator.ts'
import type { GoalOption, ProgressEntry, RunningLevel } from '../../../api/src/types.ts'
import { supabase } from './supabase'

const STORAGE_KEY_PREFIX = 'runwise_app_state_v2_'

export interface UserSetup {
  userId: string
  email?: string
  name?: string
  runningLevel: RunningLevel
  goal: GoalOption
  appleWatch: boolean
}

export interface PersistedAppState {
  setup: UserSetup | null
  progress: ProgressEntry[]
  hasActiveEntitlement: boolean
}

export const EMPTY_APP_STATE: PersistedAppState = {
  setup: null,
  progress: [],
  hasActiveEntitlement: false,
}

function getStorageKey(userId: string): string {
  return `${STORAGE_KEY_PREFIX}${userId}`
}

export async function loadLocalAppState(userId: string): Promise<PersistedAppState> {
  try {
    const raw = await AsyncStorage.getItem(getStorageKey(userId))
    if (!raw) return EMPTY_APP_STATE
    return { ...EMPTY_APP_STATE, ...JSON.parse(raw) }
  } catch {
    return EMPTY_APP_STATE
  }
}

export async function saveLocalAppState(userId: string, state: PersistedAppState): Promise<void> {
  await AsyncStorage.setItem(getStorageKey(userId), JSON.stringify(state))
}

/**
 * Hydrates the authenticated user's profile, progress logs, and entitlement
 * from Supabase, falling back to local cache if offline.
 */
export async function loadUserAppState(userId: string): Promise<PersistedAppState> {
  const cached = await loadLocalAppState(userId)
  if (!supabase) return cached

  try {
    const [profileRes, progressRes, entitlementRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, email, name, running_level, goal, apple_watch')
        .eq('id', userId)
        .maybeSingle(),
      supabase
        .from('progress_logs')
        .select('id, user_id, workout_id, workout_title, duration_minutes, status, completed_at')
        .eq('user_id', userId)
        .order('completed_at', { ascending: false }),
      supabase
        .from('entitlements')
        .select('status, valid_until')
        .eq('user_id', userId)
        .maybeSingle(),
    ])

    const setup: UserSetup | null = profileRes.data
      ? {
          userId: profileRes.data.id,
          email: profileRes.data.email ?? undefined,
          name: profileRes.data.name ?? undefined,
          runningLevel: (profileRes.data.running_level as RunningLevel) ?? 'cant_run',
          goal: (profileRes.data.goal as GoalOption) ?? 'first_5k',
          appleWatch: Boolean(profileRes.data.apple_watch),
        }
      : cached.setup

    const progress: ProgressEntry[] = Array.isArray(progressRes.data)
      ? progressRes.data.map((row) => ({
          id: row.id,
          userId: row.user_id,
          workoutId: row.workout_id,
          workoutTitle: row.workout_title,
          durationMinutes: row.duration_minutes,
          status: 'completed',
          completedAt: row.completed_at,
        }))
      : cached.progress

    const entitlementValid =
      entitlementRes.data?.status === 'active' &&
      (!entitlementRes.data.valid_until ||
        new Date(entitlementRes.data.valid_until).getTime() > Date.now())

    const hydrated: PersistedAppState = {
      setup,
      progress,
      hasActiveEntitlement: Boolean(entitlementValid || cached.hasActiveEntitlement),
    }

    await saveLocalAppState(userId, hydrated)
    return hydrated
  } catch {
    return cached
  }
}

export async function saveUserOnboardingToRemote(setup: UserSetup): Promise<void> {
  if (!supabase) return

  await supabase.from('profiles').upsert({
    id: setup.userId,
    email: setup.email ?? null,
    name: setup.name ?? null,
    running_level: setup.runningLevel,
    goal: setup.goal,
    apple_watch: setup.appleWatch,
  })

  const plan = generateTrainingPlan(setup.userId, setup.runningLevel, `plan-${setup.userId.slice(0, 8)}`)
  await supabase.from('plans').upsert({
    id: plan.id,
    user_id: setup.userId,
    goal: plan.goal,
    running_level: plan.runningLevel,
    status: plan.status,
    current_week: plan.currentWeek,
    weeks_total: plan.weeksTotal,
  })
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
    completed_at: entry.completedAt,
  })
}
