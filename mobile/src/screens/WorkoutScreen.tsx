import React, { useEffect, useState } from 'react'
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native'
import * as Haptics from 'expo-haptics'
import * as Speech from 'expo-speech'
import type { EffortRating, Workout } from '../../../api/src/types.ts'
import {
  createInitialWorkoutState,
  getCurrentAndNextStep,
  pauseWorkoutState,
  resumeWorkoutState,
  skipToNextStep,
  startWorkoutState,
  syncWorkoutToNow,
  type WorkoutTimerState,
} from '../../../api/src/workoutStateMachine.ts'
import { colors, radius, spacing, typography } from '../theme/tokens'

const EFFORT_OPTIONS: Array<{ value: EffortRating; label: string }> = [
  { value: 'easy', label: 'Easy' },
  { value: 'just_right', label: 'Just right' },
  { value: 'hard', label: 'Hard' },
]

interface Props {
  workout: Workout
  defaultVoiceEnabled?: boolean
  onComplete: (workout: Workout, effort?: EffortRating) => void
  onExit: () => void
}

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export function WorkoutScreen({
  workout,
  defaultVoiceEnabled = true,
  onComplete,
  onExit,
}: Props) {
  const [timerState, setTimerState] = useState<WorkoutTimerState>(() => {
    const now = Date.now()
    return startWorkoutState(createInitialWorkoutState(workout, now), now)
  })
  const [voiceEnabled, setVoiceEnabled] = useState(defaultVoiceEnabled)
  const [effort, setEffort] = useState<EffortRating | undefined>('just_right')

  const { current, next } = getCurrentAndNextStep(timerState, workout)

  function announceStep(label: string) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
    if (voiceEnabled) {
      Speech.stop()
      Speech.speak(label === 'Easy Run' ? 'Time to run. Easy pace.' : label, {
        rate: 0.98,
      })
    }
  }

  useEffect(() => {
    if (current) announceStep(current.label)
    return () => {
      Speech.stop()
    }
  }, [])

  useEffect(() => {
    if (timerState.status !== 'running') return

    const syncTick = () => {
      setTimerState((prev) => {
        const result = syncWorkoutToNow(prev, workout, Date.now())
        if (result.completed && prev.status !== 'completed') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
          if (voiceEnabled) Speech.speak('Workout complete. Great job.')
        } else if (result.stepChanged) {
          const nextStepObj = workout.steps[result.state.stepIndex]
          if (nextStepObj) announceStep(nextStepObj.label)
        }
        return result.state
      })
    }

    const interval = setInterval(syncTick, 500)
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') syncTick()
    })

    return () => {
      clearInterval(interval)
      appStateSub.remove()
    }
  }, [timerState.status, voiceEnabled, workout])

  function handlePauseResume() {
    Haptics.selectionAsync().catch(() => {})
    const now = Date.now()
    setTimerState((prev) =>
      prev.status === 'running' ? pauseWorkoutState(prev, now) : resumeWorkoutState(prev, now)
    )
  }

  function handleNextStep() {
    Haptics.selectionAsync().catch(() => {})
    setTimerState((prev) => {
      const updated = skipToNextStep(prev, workout, Date.now())
      const stepObj = workout.steps[updated.stepIndex]
      if (updated.status !== 'completed' && stepObj) {
        announceStep(stepObj.label)
      }
      return updated
    })
  }

  if (timerState.status === 'completed') {
    return (
      <View style={styles.root}>
        <View style={styles.completedCard}>
          <Text style={styles.eyebrow}>WORKOUT COMPLETE</Text>
          <Text style={styles.title}>{workout.title}</Text>
          <Text style={styles.subtitle}>
            You completed {workout.durationMinutes} minutes. Every run counts.
          </Text>

          <Text style={styles.effortLabel}>How did that feel?</Text>
          <View style={styles.effortRow}>
            {EFFORT_OPTIONS.map((item) => {
              const active = effort === item.value
              return (
                <Pressable
                  key={item.value}
                  style={[styles.effortPill, active && styles.effortPillActive]}
                  onPress={() => setEffort(item.value)}
                >
                  <Text style={styles.effortText}>{item.label}</Text>
                </Pressable>
              )
            })}
          </View>

          <Pressable style={styles.cta} onPress={() => onComplete(workout, effort)}>
            <Text style={styles.ctaText}>Finish</Text>
          </Pressable>
        </View>
      </View>
    )
  }

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={onExit}>
          <Text style={styles.backText}>Back</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Today’s run</Text>
        <Pressable onPress={() => setVoiceEnabled((v) => !v)}>
          <Text style={styles.backText}>{voiceEnabled ? 'Voice on' : 'Muted'}</Text>
        </Pressable>
      </View>

      <View style={styles.stepCard}>
        <Text style={styles.stepProgress}>
          Step {timerState.stepIndex + 1} of {workout.steps.length}
        </Text>
        <Text style={styles.stepTitle}>{current?.label ?? 'Easy Run'}</Text>
        <Text style={styles.timer}>{formatClock(timerState.stepRemainingSeconds)}</Text>
        <Text style={styles.cueNote}>
          {current?.note ?? (current?.type === 'run' ? 'Time to run' : 'Follow the plan.')}
        </Text>
      </View>

      <View style={styles.nextCard}>
        <Text style={styles.nextLabel}>
          {next ? `Next: ${next.label} (${next.durationMinutes} min)` : 'Final step'}
        </Text>
      </View>

      <View style={styles.controls}>
        <Pressable style={styles.cta} onPress={handlePauseResume}>
          <Text style={styles.ctaText}>
            {timerState.status === 'running' ? 'Pause' : 'Resume'}
          </Text>
        </Pressable>
        <Pressable style={styles.secondaryBtn} onPress={handleNextStep}>
          <Text style={styles.secondaryText}>Next step</Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, padding: spacing.lg, justifyContent: 'space-between' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backText: { ...typography.caption, color: colors.textMuted },
  headerTitle: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
  stepCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.large,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepProgress: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.xs },
  stepTitle: { ...typography.h1, color: colors.textPrimary, textAlign: 'center' },
  timer: {
    fontSize: 64,
    fontWeight: '700',
    color: colors.textPrimary,
    marginVertical: spacing.md,
    fontVariant: ['tabular-nums'],
  },
  cueNote: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
  nextCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  nextLabel: { ...typography.body, fontWeight: '500', color: colors.textPrimary },
  controls: { gap: spacing.sm },
  cta: {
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
  completedCard: {
    marginTop: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.large,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  eyebrow: { ...typography.caption, color: colors.success, letterSpacing: 1 },
  title: { ...typography.h1, color: colors.textPrimary },
  subtitle: { ...typography.body, color: colors.textMuted },
  effortLabel: { ...typography.caption, color: colors.textPrimary, marginTop: spacing.xs },
  effortRow: { flexDirection: 'row', gap: spacing.xs },
  effortPill: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: radius.medium,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  effortPillActive: {
    borderColor: colors.textPrimary,
    backgroundColor: '#F6FBE0',
  },
  effortText: { ...typography.caption, fontWeight: '600', color: colors.textPrimary },
})
