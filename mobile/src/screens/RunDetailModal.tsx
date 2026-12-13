import React from 'react'
import { Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native'
import { formatDistance, formatPace } from '../../../api/src/gpsMetrics.ts'
import type { DistanceUnit, EffortRating, ProgressEntry } from '../../../api/src/types.ts'
import { RoutePreview } from '../components/RoutePreview'
import { getHealthSyncStatus } from '../lib/healthSync'
import { colors, radius, spacing, typography } from '../theme/tokens'

const EFFORT_LABELS: Record<EffortRating, string> = {
  easy: 'Easy',
  just_right: 'Just right',
  hard: 'Hard',
}

interface Props {
  entry: ProgressEntry | null
  distanceUnit: DistanceUnit
  onClose: () => void
}

export function RunDetailModal({ entry, distanceUnit, onClose }: Props) {
  if (!entry) return null
  const health = getHealthSyncStatus()
  const hasRoute = Array.isArray(entry.routePoints) && entry.routePoints.length >= 2

  return (
    <Modal visible={Boolean(entry)} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Run summary</Text>
          <Pressable onPress={onClose}>
            <Text style={styles.closeText}>Done</Text>
          </Pressable>
        </View>

        <ScrollView style={styles.root} contentContainerStyle={styles.content}>
          <Text style={styles.eyebrow}>
            {new Date(entry.completedAt).toLocaleDateString(undefined, {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </Text>
          <Text style={styles.title}>{entry.workoutTitle}</Text>

          {hasRoute ? (
            <View style={styles.mapCard}>
              <RoutePreview points={entry.routePoints!} width={300} height={180} />
              <View style={styles.legendRow}>
                <Text style={styles.legendText}>Start (Lime) · Finish (Dark)</Text>
              </View>
            </View>
          ) : (
            <View style={styles.noMapCard}>
              <Text style={styles.noMapTitle}>Timer-only session</Text>
              <Text style={styles.noMapBody}>
                Turn GPS on during outdoor runs to save your route map and pace.
              </Text>
            </View>
          )}

          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{entry.durationMinutes} min</Text>
              <Text style={styles.statLabel}>Duration</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>
                {entry.distanceMeters ? formatDistance(entry.distanceMeters, distanceUnit) : '—'}
              </Text>
              <Text style={styles.statLabel}>Distance</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>
                {entry.avgPaceSecPerKm ? formatPace(entry.avgPaceSecPerKm, distanceUnit) : '—'}
              </Text>
              <Text style={styles.statLabel}>Avg pace</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>
                {entry.effort ? EFFORT_LABELS[entry.effort] : '—'}
              </Text>
              <Text style={styles.statLabel}>Effort</Text>
            </View>
          </View>

          <View style={styles.healthCard}>
            <Text style={styles.healthTitle}>{health.platformLabel} Sync</Text>
            <Text style={styles.healthBody}>{health.summary}</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerTitle: { ...typography.h2, color: colors.textPrimary },
  closeText: { ...typography.body, fontWeight: '600', color: colors.textMuted },
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  eyebrow: { ...typography.caption, color: colors.textMuted, textTransform: 'uppercase' },
  title: { ...typography.h1, color: colors.textPrimary },
  mapCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.large,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs,
  },
  legendRow: { alignItems: 'center' },
  legendText: { ...typography.caption, color: colors.textMuted },
  noMapCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  noMapTitle: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
  noMapBody: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  statBox: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: { ...typography.h2, color: colors.textPrimary },
  statLabel: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  healthCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  healthTitle: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
  healthBody: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
})
