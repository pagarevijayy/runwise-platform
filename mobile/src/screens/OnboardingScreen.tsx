import React, { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import type { GoalOption, RunningLevel } from '../../../api/src/types.ts'
import { DEFAULT_RUNNER_PREFS, type UserSetup } from '../lib/storage'
import { colors, radius, spacing, typography } from '../theme/tokens'

const LEVELS: Array<{ value: RunningLevel; label: string; hint: string }> = [
  { value: 'cant_run', label: 'Can’t run yet', hint: 'Starting from scratch with walk/run intervals' },
  { value: 'under_2k', label: 'Under 2K', hint: 'Can jog a few minutes at a time' },
  { value: '2_5k', label: '2–5K', hint: 'Building consistency toward 5K' },
  { value: '5k_plus', label: '5K+', hint: 'Getting back into steady 5K rhythm' },
]

const GOALS: Array<{ value: GoalOption; label: string }> = [
  { value: 'first_5k', label: 'First 5K' },
  { value: '5k_continuous', label: '5K nonstop' },
  { value: 'faster_5k', label: 'Faster 5K' },
  { value: 'first_10k', label: 'First 10K' },
  { value: 'return_to_running', label: 'Return to run' },
]

interface Props {
  userId: string
  email?: string
  name?: string
  onComplete: (setup: UserSetup) => void
}

export function OnboardingScreen({ userId, email, name, onComplete }: Props) {
  const [runningLevel, setRunningLevel] = useState<RunningLevel>('cant_run')
  const [goal, setGoal] = useState<GoalOption>('first_5k')
  const [appleWatch, setAppleWatch] = useState<boolean>(false)

  function handleStart() {
    onComplete({
      userId,
      email,
      name,
      runningLevel,
      goal,
      appleWatch,
      ...DEFAULT_RUNNER_PREFS,
    })
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>YOUR FIRST 5K STARTS HERE</Text>
      <Text style={styles.title}>Welcome to RunWise</Text>
      <Text style={styles.subtitle}>
        RunWise creates a personalized training plan and guides you through every workout.
      </Text>

      <Text style={styles.sectionLabel}>Where are you starting?</Text>
      <View style={styles.stack}>
        {LEVELS.map((item) => {
          const active = runningLevel === item.value
          return (
            <Pressable
              key={item.value}
              style={[styles.card, active && styles.cardActive]}
              onPress={() => setRunningLevel(item.value)}
            >
              <Text style={styles.cardTitle}>{item.label}</Text>
              <Text style={styles.cardHint}>{item.hint}</Text>
            </Pressable>
          )
        })}
      </View>

      <Text style={styles.sectionLabel}>What’s your goal?</Text>
      <View style={styles.goalWrap}>
        {GOALS.map((item) => {
          const active = goal === item.value
          return (
            <Pressable
              key={item.value}
              style={[styles.goalChip, active && styles.cardActive]}
              onPress={() => setGoal(item.value)}
            >
              <Text style={styles.pillText}>{item.label}</Text>
            </Pressable>
          )
        })}
      </View>

      <Text style={styles.sectionLabel}>Do you run with an Apple Watch?</Text>
      <View style={styles.row}>
        {[
          { label: 'Phone only', value: false },
          { label: 'Yes, Apple Watch', value: true },
        ].map((item) => {
          const active = appleWatch === item.value
          return (
            <Pressable
              key={item.label}
              style={[styles.pill, active && styles.cardActive]}
              onPress={() => setAppleWatch(item.value)}
            >
              <Text style={styles.pillText}>{item.label}</Text>
            </Pressable>
          )
        })}
      </View>

      <Pressable style={styles.cta} onPress={handleStart}>
        <Text style={styles.ctaText}>Get started</Text>
      </Pressable>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  eyebrow: {
    ...typography.caption,
    color: colors.textMuted,
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  title: { ...typography.h1, color: colors.textPrimary, marginBottom: spacing.sm },
  subtitle: { ...typography.body, color: colors.textMuted, marginBottom: spacing.lg },
  sectionLabel: {
    ...typography.caption,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  stack: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  goalWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  goalChip: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  cardActive: {
    borderColor: colors.textPrimary,
    backgroundColor: '#F6FBE0',
  },
  cardTitle: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
  cardHint: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  pill: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
  },
  pillText: { ...typography.caption, fontWeight: '600', color: colors.textPrimary, textAlign: 'center' },
  cta: {
    marginTop: spacing.xl,
    backgroundColor: colors.accent,
    borderRadius: radius.large,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  ctaText: { ...typography.body, fontWeight: '700', color: colors.textPrimary },
})
