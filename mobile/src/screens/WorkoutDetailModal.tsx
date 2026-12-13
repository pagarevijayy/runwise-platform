import React from 'react'
import { Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native'
import { formatPaceRange } from '../../../api/src/paceZones.ts'
import { formatFriendlyDate } from '../../../api/src/planGenerator.ts'
import type { DistanceUnit, Workout } from '../../../api/src/types.ts'
import { WorkoutStepTimeline } from '../components/WorkoutStepTimeline'
import { colors, radius, spacing, typography } from '../theme/tokens'

interface Props {
  workout: Workout | null
  distanceUnit: DistanceUnit
  isCompleted: boolean
  onStart: (workout: Workout) => void
  onManage: (workout: Workout) => void
  onClose: () => void
}

export function WorkoutDetailModal({
  workout,
  distanceUnit,
  isCompleted,
  onStart,
  onManage,
  onClose,
}: Props) {
  if (!workout) return null

  return (
    <Modal visible={Boolean(workout)} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Workout detail</Text>
          <Pressable onPress={onClose}>
            <Text style={styles.closeText}>Done</Text>
          </Pressable>
        </View>

        <ScrollView style={styles.root} contentContainerStyle={styles.content}>
          <View style={styles.metaRow}>
            <Text style={styles.pill}>{workout.sessionType.toUpperCase()}</Text>
            <Text style={styles.metaText}>
              Week {workout.weekNumber}
              {workout.scheduledDate ? ` · ${formatFriendlyDate(workout.scheduledDate)}` : ''}
            </Text>
          </View>

          <Text style={styles.title}>{workout.title}</Text>
          <Text style={styles.duration}>{workout.durationMinutes} min total</Text>

          <View style={styles.whyCard}>
            <Text style={styles.whyLabel}>WHY THIS WORKOUT</Text>
            <Text style={styles.whyText}>{workout.coachWhy}</Text>
          </View>

          <View style={styles.timelineCard}>
            <Text style={styles.sectionLabel}>Session structure</Text>
            <WorkoutStepTimeline steps={workout.steps} showLegend />
          </View>

          <View style={styles.stepsCard}>
            {workout.steps.map((step, idx) => {
              const pace = formatPaceRange(step.targetPaceRange, distanceUnit)
              return (
                <View
                  key={step.id}
                  style={[styles.stepRow, idx > 0 && styles.stepRowBorder]}
                >
                  <Text style={styles.stepNum}>{idx + 1}</Text>
                  <View style={styles.stepBody}>
                    <View style={styles.stepTop}>
                      <Text style={styles.stepLabel}>{step.label}</Text>
                      <Text style={styles.stepDur}>{step.durationMinutes} min</Text>
                    </View>
                    {pace ? <Text style={styles.stepPace}>Target: {pace}</Text> : null}
                    {step.note || step.effortCue ? (
                      <Text style={styles.stepNote}>{step.note ?? step.effortCue}</Text>
                    ) : null}
                  </View>
                </View>
              )
            })}
          </View>

          <Pressable style={styles.cta} onPress={() => onStart(workout)}>
            <Text style={styles.ctaText}>
              {isCompleted ? 'Repeat workout' : 'Start workout'}
            </Text>
          </Pressable>

          {!isCompleted && (
            <Pressable style={styles.secondaryBtn} onPress={() => onManage(workout)}>
              <Text style={styles.secondaryText}>
                {workout.isSkipped ? 'Restore to plan' : 'Move day or skip'}
              </Text>
            </Pressable>
          )}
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
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pill: {
    ...typography.caption,
    fontWeight: '700',
    backgroundColor: colors.accent,
    color: colors.textPrimary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.small,
    overflow: 'hidden',
  },
  metaText: { ...typography.caption, color: colors.textMuted },
  title: { ...typography.h1, color: colors.textPrimary },
  duration: { ...typography.body, color: colors.success, fontWeight: '600', marginTop: -8 },
  whyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  whyLabel: { ...typography.caption, color: colors.textMuted, letterSpacing: 0.8 },
  whyText: { ...typography.body, color: colors.textPrimary },
  timelineCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  sectionLabel: { ...typography.caption, fontWeight: '700', color: colors.textPrimary },
  stepsCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  stepRowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  stepNum: {
    ...typography.caption,
    width: 24,
    height: 24,
    borderRadius: 12,
    textAlign: 'center',
    lineHeight: 24,
    backgroundColor: colors.background,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  stepBody: { flex: 1, gap: 2 },
  stepTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stepLabel: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
  stepDur: { ...typography.caption, fontWeight: '600', color: colors.textMuted },
  stepPace: { ...typography.caption, fontWeight: '700', color: colors.success },
  stepNote: { ...typography.caption, color: colors.textMuted },
  cta: {
    marginTop: spacing.xs,
    backgroundColor: colors.accent,
    borderRadius: radius.large,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  ctaText: { ...typography.body, fontWeight: '700', color: colors.textPrimary },
  secondaryBtn: {
    backgroundColor: colors.surface,
    borderRadius: radius.large,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryText: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
})
