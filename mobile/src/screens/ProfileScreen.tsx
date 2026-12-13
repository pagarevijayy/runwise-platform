import React, { useEffect, useState } from 'react'
import {
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import type { DistanceUnit, GoalOption, RunningLevel, WeekdayKey } from '../../../api/src/types.ts'
import type { UserSetup } from '../lib/storage'
import { colors, radius, spacing, typography } from '../theme/tokens'

const LEVELS: Array<{ value: RunningLevel; label: string }> = [
  { value: 'cant_run', label: 'Can’t run yet' },
  { value: 'under_2k', label: 'Under 2K' },
  { value: '2_5k', label: '2–5K' },
  { value: '5k_plus', label: '5K+' },
]

const GOALS: Array<{ value: GoalOption; label: string }> = [
  { value: 'first_5k', label: 'First 5K' },
  { value: '5k_continuous', label: '5K nonstop' },
  { value: 'faster_5k', label: 'Faster 5K' },
  { value: 'first_10k', label: 'First 10K' },
  { value: 'return_to_running', label: 'Return to run' },
]

const WEEKDAYS: Array<{ key: WeekdayKey; short: string }> = [
  { key: 'mon', short: 'M' },
  { key: 'tue', short: 'T' },
  { key: 'wed', short: 'W' },
  { key: 'thu', short: 'T' },
  { key: 'fri', short: 'F' },
  { key: 'sat', short: 'S' },
  { key: 'sun', short: 'S' },
]

interface Props {
  visible: boolean
  setup: UserSetup
  hasEntitlement: boolean
  paymentsEnabled: boolean
  priceInr: number
  onSave: (updated: UserSetup) => void
  onOpenUpgrade: () => void
  onSignOut: () => void
  onClose: () => void
}

export function ProfileScreen({
  visible,
  setup,
  hasEntitlement,
  paymentsEnabled,
  priceInr,
  onSave,
  onOpenUpgrade,
  onSignOut,
  onClose,
}: Props) {
  const [name, setName] = useState(setup.name ?? '')
  const [runningLevel, setRunningLevel] = useState<RunningLevel>(setup.runningLevel)
  const [goal, setGoal] = useState<GoalOption>(setup.goal)
  const [appleWatch, setAppleWatch] = useState<boolean>(setup.appleWatch)
  const [daysPerWeek, setDaysPerWeek] = useState<2 | 3 | 4>(setup.daysPerWeek)
  const [preferredDays, setPreferredDays] = useState<WeekdayKey[]>(setup.preferredDays)
  const [voiceCues, setVoiceCues] = useState<boolean>(setup.voiceCues)
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>(setup.distanceUnit)
  const [benchmark5kMins, setBenchmark5kMins] = useState<string>(
    setup.benchmark5kSeconds ? String(Math.round(setup.benchmark5kSeconds / 60)) : ''
  )
  const [targetRaceDate, setTargetRaceDate] = useState<string>(setup.targetRaceDate ?? '')
  const [validationError, setValidationError] = useState('')

  useEffect(() => {
    if (!visible) return
    setName(setup.name ?? '')
    setRunningLevel(setup.runningLevel)
    setGoal(setup.goal)
    setAppleWatch(setup.appleWatch)
    setDaysPerWeek(setup.daysPerWeek)
    setPreferredDays(setup.preferredDays)
    setVoiceCues(setup.voiceCues)
    setDistanceUnit(setup.distanceUnit)
    setBenchmark5kMins(
      setup.benchmark5kSeconds ? String(Math.round(setup.benchmark5kSeconds / 60)) : ''
    )
    setTargetRaceDate(setup.targetRaceDate ?? '')
    setValidationError('')
  }, [visible, setup])

  function toggleWeekday(day: WeekdayKey) {
    setPreferredDays((prev) => {
      if (prev.includes(day)) {
        return prev.length > 1 ? prev.filter((d) => d !== day) : prev
      }
      return [...prev, day]
    })
  }

  function handleSave() {
    setValidationError('')
    const trimmedMins = benchmark5kMins.trim()
    let benchmark5kSeconds: number | undefined
    if (trimmedMins.length > 0) {
      const parsedMins = Number(trimmedMins)
      if (!Number.isFinite(parsedMins) || parsedMins < 12 || parsedMins > 90) {
        setValidationError('Recent 5K time should be between 12 and 90 minutes (or leave blank).')
        return
      }
      benchmark5kSeconds = Math.round(parsedMins * 60)
    }

    const trimmedRaceDate = targetRaceDate.trim()
    let cleanRaceDate: string | undefined
    if (trimmedRaceDate.length > 0) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedRaceDate)) {
        setValidationError('Target race date must use YYYY-MM-DD format (e.g. 2027-02-15).')
        return
      }
      cleanRaceDate = trimmedRaceDate
    }

    onSave({
      ...setup,
      name: name.trim() || undefined,
      runningLevel,
      goal,
      appleWatch,
      daysPerWeek,
      preferredDays,
      voiceCues,
      distanceUnit,
      benchmark5kSeconds,
      targetRaceDate: cleanRaceDate,
    })
    onClose()
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profile</Text>
          <Pressable onPress={onClose}>
            <Text style={styles.closeText}>Done</Text>
          </Pressable>
        </View>

        <ScrollView style={styles.root} contentContainerStyle={styles.content}>
          <Text style={styles.sectionLabel}>Account</Text>
          <View style={styles.card}>
            <Text style={styles.fieldLabel}>Name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor={colors.textMuted}
            />
            {setup.email ? (
              <Text style={styles.emailText}>Signed in as {setup.email}</Text>
            ) : null}
          </View>

          <Text style={styles.sectionLabel}>Training plan</Text>
          <View style={styles.card}>
            <Text style={styles.fieldLabel}>Current level</Text>
            <View style={styles.grid}>
              {LEVELS.map((item) => {
                const active = runningLevel === item.value
                return (
                  <Pressable
                    key={item.value}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setRunningLevel(item.value)}
                  >
                    <Text style={styles.chipText}>{item.label}</Text>
                  </Pressable>
                )
              })}
            </View>

            <Text style={[styles.fieldLabel, styles.topGap]}>Goal</Text>
            <View style={styles.grid}>
              {GOALS.map((item) => {
                const active = goal === item.value
                return (
                  <Pressable
                    key={item.value}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setGoal(item.value)}
                  >
                    <Text style={styles.chipText}>{item.label}</Text>
                  </Pressable>
                )
              })}
            </View>

            <Text style={[styles.fieldLabel, styles.topGap]}>Runs per week</Text>
            <View style={styles.row}>
              {([2, 3, 4] as const).map((count) => {
                const active = daysPerWeek === count
                return (
                  <Pressable
                    key={count}
                    style={[styles.chip, styles.flexItem, active && styles.chipActive]}
                    onPress={() => setDaysPerWeek(count)}
                  >
                    <Text style={styles.chipText}>{count} days</Text>
                  </Pressable>
                )
              })}
            </View>

            <Text style={[styles.fieldLabel, styles.topGap]}>
              Preferred run days ({preferredDays.length}/{daysPerWeek} selected)
            </Text>
            <View style={styles.dayRow}>
              {WEEKDAYS.map((day) => {
                const active = preferredDays.includes(day.key)
                return (
                  <Pressable
                    key={day.key}
                    style={[styles.dayDot, active && styles.dayDotActive]}
                    onPress={() => toggleWeekday(day.key)}
                  >
                    <Text style={styles.dayText}>{day.short}</Text>
                  </Pressable>
                )
              })}
            </View>

            <Text style={[styles.fieldLabel, styles.topGap]}>Recent 5K time (optional, min)</Text>
            <TextInput
              style={styles.input}
              value={benchmark5kMins}
              onChangeText={setBenchmark5kMins}
              placeholder="e.g. 32 (leave blank for beginner talk-test)"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
            />

            <Text style={[styles.fieldLabel, styles.topGap]}>Target race date (optional, YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              value={targetRaceDate}
              onChangeText={setTargetRaceDate}
              placeholder="2027-02-15"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
            />
          </View>

          <Text style={styles.sectionLabel}>Coaching & device</Text>
          <View style={styles.card}>
            <Text style={styles.fieldLabel}>Watch setup</Text>
            <View style={styles.row}>
              {[
                { label: 'Phone only', value: false },
                { label: 'Apple Watch', value: true },
              ].map((item) => {
                const active = appleWatch === item.value
                return (
                  <Pressable
                    key={item.label}
                    style={[styles.chip, styles.flexItem, active && styles.chipActive]}
                    onPress={() => setAppleWatch(item.value)}
                  >
                    <Text style={styles.chipText}>{item.label}</Text>
                  </Pressable>
                )
              })}
            </View>

            <Text style={[styles.fieldLabel, styles.topGap]}>Voice cues during runs</Text>
            <View style={styles.row}>
              {[
                { label: 'Voice on', value: true },
                { label: 'Muted', value: false },
              ].map((item) => {
                const active = voiceCues === item.value
                return (
                  <Pressable
                    key={item.label}
                    style={[styles.chip, styles.flexItem, active && styles.chipActive]}
                    onPress={() => setVoiceCues(item.value)}
                  >
                    <Text style={styles.chipText}>{item.label}</Text>
                  </Pressable>
                )
              })}
            </View>

            <Text style={[styles.fieldLabel, styles.topGap]}>Distance unit</Text>
            <View style={styles.row}>
              {(['km', 'mi'] as const).map((unit) => {
                const active = distanceUnit === unit
                return (
                  <Pressable
                    key={unit}
                    style={[styles.chip, styles.flexItem, active && styles.chipActive]}
                    onPress={() => setDistanceUnit(unit)}
                  >
                    <Text style={styles.chipText}>{unit.toUpperCase()}</Text>
                  </Pressable>
                )
              })}
            </View>
          </View>

          <Text style={styles.sectionLabel}>Membership</Text>
          <View style={styles.card}>
            <Text style={styles.membershipTitle}>
              {hasEntitlement
                ? 'RunWise Pro (Active)'
                : paymentsEnabled
                ? 'Free starter workouts'
                : 'Early Access (Free)'}
            </Text>
            {paymentsEnabled && !hasEntitlement ? (
              <Pressable style={styles.upgradeBtn} onPress={onOpenUpgrade}>
                <Text style={styles.upgradeText}>Upgrade with UPI · ₹{priceInr}/mo</Text>
              </Pressable>
            ) : null}
          </View>

          {validationError ? <Text style={styles.errorText}>{validationError}</Text> : null}

          <Pressable style={styles.saveCta} onPress={handleSave}>
            <Text style={styles.saveText}>Save changes</Text>
          </Pressable>

          <Pressable style={styles.signOutBtn} onPress={onSignOut}>
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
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
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.sm },
  sectionLabel: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fieldLabel: { ...typography.caption, color: colors.textPrimary, marginBottom: spacing.xs },
  topGap: { marginTop: spacing.md },
  input: {
    backgroundColor: colors.background,
    borderRadius: radius.small,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    color: colors.textPrimary,
  },
  emailText: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.xs },
  flexItem: { flex: 1 },
  chip: {
    backgroundColor: colors.background,
    borderRadius: radius.small,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  chipActive: {
    borderColor: colors.textPrimary,
    backgroundColor: '#F6FBE0',
  },
  chipText: { ...typography.caption, fontWeight: '600', color: colors.textPrimary },
  dayRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
  dayDot: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  dayDotActive: {
    borderColor: colors.textPrimary,
    backgroundColor: colors.accent,
  },
  dayText: { ...typography.caption, fontWeight: '700', color: colors.textPrimary },
  membershipTitle: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
  upgradeBtn: {
    marginTop: spacing.sm,
    backgroundColor: colors.accent,
    borderRadius: radius.small,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  upgradeText: { ...typography.caption, fontWeight: '700', color: colors.textPrimary },
  saveCta: {
    marginTop: spacing.lg,
    backgroundColor: colors.accent,
    borderRadius: radius.large,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
    marginTop: spacing.sm,
  },
  saveText: { ...typography.body, fontWeight: '700', color: colors.textPrimary },
  signOutBtn: {
    marginTop: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.large,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  signOutText: { ...typography.body, fontWeight: '600', color: colors.danger },
})
