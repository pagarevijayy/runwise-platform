import { NativeModules, Platform } from 'react-native'
import type { ProgressEntry } from '../../../api/src/types.ts'

export interface HealthSyncStatus {
  platformLabel: string
  availableInCurrentBuild: boolean
  summary: string
}

/**
 * Reports whether native Apple HealthKit / Android Health Connect modules
 * are compiled into the current runtime (unavailable in Expo Go).
 */
export function getHealthSyncStatus(): HealthSyncStatus {
  const platformLabel = Platform.OS === 'ios' ? 'Apple Health' : 'Health Connect'
  const hasNativeBridge =
    Platform.OS === 'ios'
      ? Boolean(NativeModules.AppleHealthKit)
      : Boolean(NativeModules.RNHealthConnect)

  if (!hasNativeBridge) {
    return {
      platformLabel,
      availableInCurrentBuild: false,
      summary: `${platformLabel} sync (heart rate & ring write-back) activates in TestFlight / EAS native builds.`,
    }
  }

  return {
    platformLabel,
    availableInCurrentBuild: true,
    summary: `${platformLabel} connected.`,
  }
}

export async function exportWorkoutToOsHealth(
  _entry: ProgressEntry
): Promise<{ synced: boolean; reason?: string }> {
  const status = getHealthSyncStatus()
  return { synced: false, reason: status.summary }
}
