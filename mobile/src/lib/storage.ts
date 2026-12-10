import AsyncStorage from '@react-native-async-storage/async-storage'
import type { GoalOption, ProgressEntry, RunningLevel } from '../../../api/src/types.ts'
import { supabase } from './supabase'

const STORAGE_KEY = 'runwise_app_state_v1'

export interface UserSetup {
  userId: string
  runningLevel: RunningLevel
  goal: GoalOption
  appleWatch: boolean
}

export interface PersistedAppState {
  setup: UserSetup | null
  progress: ProgressEntry[]
  hasActiveEntitlement: boolean
}

const DEFAULT_STATE: PersistedAppState = {
  setup: null,
  progress: [],
  hasActiveEntitlement: false,
}

export async function loadAppState(): Promise<PersistedAppState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_STATE
    return { ...DEFAULT_STATE, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_STATE
  }
}

export async function saveAppState(state: PersistedAppState): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state))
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
