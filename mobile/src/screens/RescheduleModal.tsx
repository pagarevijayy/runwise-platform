import React from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { getAvailableRescheduleDates } from '../../../api/src/planGenerator.ts'
import type { Workout } from '../../../api/src/types.ts'
import { colors, radius, spacing, typography } from '../theme/tokens'

interface Props {
  workout: Workout | null
  onSelectDate: (workoutId: string, isoDate: string) => void
  onSkip: (workoutId: string) => void
  onRestore: (workoutId: string) => void
  onClose: () => void
}

export function RescheduleModal({
  workout,
  onSelectDate,
  onSkip,
  onRestore,
  onClose,
}: Props) {
  if (!workout) return null
  const dates = getAvailableRescheduleDates()

  return (
    <Modal visible={Boolean(workout)} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.eyebrow}>FLEXIBLE SCHEDULE</Text>
          <Text style={styles.title}>{workout.title}</Text>
          <Text style={styles.subtitle}>
            Move this workout to a day that fits your week, or skip it without breaking your plan.
          </Text>

          <ScrollView style={styles.dateScroll} contentContainerStyle={styles.dateList}>
            {dates.map((item) => {
              const active = workout.scheduledDate === item.isoDate && !workout.isSkipped
              return (
                <Pressable
                  key={item.isoDate}
                  style={[styles.dateOption, active && styles.dateOptionActive]}
                  onPress={() => onSelectDate(workout.id, item.isoDate)}
                >
                  <Text style={styles.dateText}>{item.label}</Text>
                  {active ? <Text style={styles.currentTag}>Current</Text> : null}
                </Pressable>
              )
            })}
          </ScrollView>

          {workout.isSkipped ? (
            <Pressable style={styles.restoreBtn} onPress={() => onRestore(workout.id)}>
              <Text style={styles.restoreText}>Restore workout to plan</Text>
            </Pressable>
          ) : (
            <Pressable style={styles.skipBtn} onPress={() => onSkip(workout.id)}>
              <Text style={styles.skipText}>Skip this workout</Text>
            </Pressable>
          )}

          <Pressable style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 34, 29, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  eyebrow: { ...typography.caption, color: colors.textMuted, letterSpacing: 1 },
  title: { ...typography.h2, color: colors.textPrimary },
  subtitle: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.xs },
  dateScroll: { maxHeight: 320 },
  dateList: { gap: spacing.xs },
  dateOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  dateOptionActive: {
    borderColor: colors.textPrimary,
    backgroundColor: '#F6FBE0',
  },
  dateText: { ...typography.body, color: colors.textPrimary },
  currentTag: { ...typography.caption, fontWeight: '700', color: colors.success },
  skipBtn: {
    marginTop: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.large,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  skipText: { ...typography.body, fontWeight: '600', color: colors.warning },
  restoreBtn: {
    marginTop: spacing.xs,
    backgroundColor: colors.accent,
    borderRadius: radius.large,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  restoreText: { ...typography.body, fontWeight: '700', color: colors.textPrimary },
  cancelBtn: { alignItems: 'center', paddingVertical: spacing.sm },
  cancelText: { ...typography.caption, color: colors.textMuted },
})
