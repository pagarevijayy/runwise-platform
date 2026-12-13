import React from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { formatDistance, formatPace } from '../../../api/src/gpsMetrics.ts'
import type { DistanceUnit, EffortRating, ProgressEntry } from '../../../api/src/types.ts'
import { colors, radius, spacing, typography } from '../theme/tokens'

const EFFORT_LABELS: Record<EffortRating, string> = {
  easy: 'Easy',
  just_right: 'Just right',
  hard: 'Hard',
}

interface Props {
  entries: ProgressEntry[]
  hasEntitlement: boolean
  paymentsEnabled: boolean
  distanceUnit?: DistanceUnit
}

export function ProgressScreen({
  entries,
  hasEntitlement,
  paymentsEnabled,
  distanceUnit = 'km',
}: Props) {
  const totalMinutes = entries.reduce((sum, item) => sum + item.durationMinutes, 0)
  const totalMeters = entries.reduce((sum, item) => sum + (item.distanceMeters ?? 0), 0)

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>RUN HISTORY</Text>
      <Text style={styles.title}>Progress</Text>

      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryNumber}>{entries.length}</Text>
          <Text style={styles.summaryLabel}>Completed runs</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryNumber}>{totalMinutes}</Text>
          <Text style={styles.summaryLabel}>Minutes moved</Text>
        </View>
      </View>

      {totalMeters > 0 && (
        <View style={styles.distanceCard}>
          <Text style={styles.distanceValue}>{formatDistance(totalMeters, distanceUnit)}</Text>
          <Text style={styles.summaryLabel}>Outdoor distance tracked</Text>
        </View>
      )}

      {paymentsEnabled && (
        <View style={styles.statusBanner}>
          <Text style={styles.statusText}>
            {hasEntitlement ? 'RunWise Pro active (UPI)' : 'Free starter workouts active'}
          </Text>
        </View>
      )}

      {entries.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Start your first run</Text>
          <Text style={styles.emptyBody}>
            Your completed workouts will appear here. You’re making progress one session at a time.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {entries.map((entry) => (
            <View key={entry.id} style={styles.historyRow}>
              <View style={styles.historyInfo}>
                <Text style={styles.historyTitle}>{entry.workoutTitle}</Text>
                <Text style={styles.historyDate}>
                  {new Date(entry.completedAt).toLocaleDateString()}
                  {entry.effort ? ` · ${EFFORT_LABELS[entry.effort]}` : ''}
                  {entry.distanceMeters
                    ? ` · ${formatDistance(entry.distanceMeters, distanceUnit)}`
                    : ''}
                  {entry.avgPaceSecPerKm
                    ? ` (${formatPace(entry.avgPaceSecPerKm, distanceUnit)})`
                    : ''}
                </Text>
              </View>
              <Text style={styles.historyDuration}>{entry.durationMinutes} min</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  eyebrow: { ...typography.caption, color: colors.textMuted, letterSpacing: 1 },
  title: { ...typography.h1, color: colors.textPrimary, marginTop: spacing.xs, marginBottom: spacing.md },
  summaryRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryNumber: { ...typography.h1, color: colors.textPrimary },
  summaryLabel: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  distanceCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  distanceValue: { ...typography.h2, color: colors.success },
  statusBanner: {
    backgroundColor: '#E5F3EC',
    borderRadius: radius.small,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  statusText: { ...typography.caption, color: colors.success },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyTitle: { ...typography.h2, color: colors.textPrimary },
  emptyBody: { ...typography.body, color: colors.textMuted, marginTop: spacing.xs },
  list: { gap: spacing.sm },
  historyRow: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  historyInfo: { flex: 1 },
  historyTitle: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
  historyDate: { ...typography.caption, color: colors.textMuted },
  historyDuration: { ...typography.caption, fontWeight: '700', color: colors.success },
})
