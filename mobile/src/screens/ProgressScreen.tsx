import React from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import type { ProgressEntry } from '../../../api/src/types.ts'
import { colors, radius, spacing, typography } from '../theme/tokens'

interface Props {
  entries: ProgressEntry[]
  hasEntitlement: boolean
  paymentsEnabled: boolean
  userEmail?: string
  onSignOut: () => void
}

export function ProgressScreen({
  entries,
  hasEntitlement,
  paymentsEnabled,
  userEmail,
  onSignOut,
}: Props) {
  const totalMinutes = entries.reduce((sum, item) => sum + item.durationMinutes, 0)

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
              <View>
                <Text style={styles.historyTitle}>{entry.workoutTitle}</Text>
                <Text style={styles.historyDate}>
                  {new Date(entry.completedAt).toLocaleDateString()}
                </Text>
              </View>
              <Text style={styles.historyDuration}>{entry.durationMinutes} min</Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.accountBox}>
        {userEmail ? <Text style={styles.accountEmail}>{userEmail}</Text> : null}
        <Pressable style={styles.signOutBtn} onPress={onSignOut}>
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  eyebrow: { ...typography.caption, color: colors.textMuted, letterSpacing: 1 },
  title: { ...typography.h1, color: colors.textPrimary, marginTop: spacing.xs, marginBottom: spacing.md },
  summaryRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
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
  },
  historyTitle: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
  historyDate: { ...typography.caption, color: colors.textMuted },
  historyDuration: { ...typography.caption, fontWeight: '700', color: colors.success },
  accountBox: {
    marginTop: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  accountEmail: { ...typography.caption, color: colors.textMuted },
  signOutBtn: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  signOutText: { ...typography.caption, fontWeight: '600', color: colors.textPrimary },
})
