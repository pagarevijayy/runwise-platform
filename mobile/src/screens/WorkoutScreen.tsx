import React, { useEffect, useRef, useState } from 'react'
import { Alert, AppState, Pressable, StyleSheet, Text, View } from 'react-native'
import * as Haptics from 'expo-haptics'
import * as Location from 'expo-location'
import * as Speech from 'expo-speech'
import {
  INITIAL_GPS_STATE,
  accumulateGpsSample,
  buildDemoParkLoopGpsState,
  computeAvgPaceSecPerKm,
  computeRollingPaceSecPerKm,
  detectCrossedSplits,
  evaluatePaceZoneGuidance,
  formatDistance,
  formatPace,
  type GpsTrackState,
} from '../../../api/src/gpsMetrics.ts'
import { formatPaceRange } from '../../../api/src/paceZones.ts'
import type {
  DistanceUnit,
  EffortRating,
  RoutePoint,
  Workout,
  WorkoutStep,
} from '../../../api/src/types.ts'
import { RoutePreview } from '../components/RoutePreview'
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

export interface WorkoutCompletionMetrics {
  distanceMeters?: number
  avgPaceSecPerKm?: number
  routePoints?: RoutePoint[]
}

interface Props {
  workout: Workout
  defaultVoiceEnabled?: boolean
  distanceUnit?: DistanceUnit
  onComplete: (
    workout: Workout,
    effort?: EffortRating,
    metrics?: WorkoutCompletionMetrics
  ) => void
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
  distanceUnit = 'km',
  onComplete,
  onExit,
}: Props) {
  const [timerState, setTimerState] = useState<WorkoutTimerState>(() => {
    const now = Date.now()
    return startWorkoutState(createInitialWorkoutState(workout, now), now)
  })
  const [voiceEnabled, setVoiceEnabled] = useState(defaultVoiceEnabled)
  const [gpsEnabled, setGpsEnabled] = useState(false)
  const [gpsNote, setGpsNote] = useState('')
  const [gpsState, setGpsState] = useState<GpsTrackState>(INITIAL_GPS_STATE)
  const [demoSimulated, setDemoSimulated] = useState(false)
  const [effort, setEffort] = useState<EffortRating | undefined>('just_right')

  const lastWarnedStepRef = useRef<number>(-1)
  const lastPaceNudgeMsRef = useRef<number>(0)
  const gpsSubRef = useRef<Location.LocationSubscription | null>(null)
  const currentRef = useRef<WorkoutStep | null>(workout.steps[0] ?? null)
  const elapsedRef = useRef(0)

  const { current, next } = getCurrentAndNextStep(timerState, workout)
  currentRef.current = current
  elapsedRef.current = timerState.totalElapsedSeconds

  function speakCue(text: string) {
    if (!voiceEnabled) return
    Speech.stop()
    Speech.speak(text, { rate: 0.98 })
  }

  function announceStep(step: WorkoutStep) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
    const unitWord = step.durationMinutes === 1 ? 'minute' : 'minutes'
    const prefix = step.type === 'run' ? 'Time to run. ' : ''
    speakCue(`${prefix}${step.label} for ${step.durationMinutes} ${unitWord}.`)
  }

  useEffect(() => {
    if (current) announceStep(current)
    return () => {
      Speech.stop()
      gpsSubRef.current?.remove()
      gpsSubRef.current = null
    }
  }, [])

  useEffect(() => {
    if (timerState.status !== 'running') return

    const syncTick = () => {
      setTimerState((prev) => {
        const result = syncWorkoutToNow(prev, workout, Date.now())
        if (result.completed && prev.status !== 'completed') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
          speakCue('Workout complete. Great job.')
        } else if (result.stepChanged) {
          const nextStepObj = workout.steps[result.state.stepIndex]
          if (nextStepObj) announceStep(nextStepObj)
        } else {
          const activeStep = workout.steps[result.state.stepIndex]
          if (
            activeStep &&
            activeStep.durationMinutes >= 2 &&
            result.state.stepRemainingSeconds <= 30 &&
            result.state.stepRemainingSeconds > 20 &&
            lastWarnedStepRef.current !== result.state.stepIndex
          ) {
            lastWarnedStepRef.current = result.state.stepIndex
            speakCue('30 seconds left.')
          }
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

  useEffect(() => {
    let active = true

    async function syncGpsWatcher() {
      if (!gpsEnabled || demoSimulated || timerState.status !== 'running') {
        gpsSubRef.current?.remove()
        gpsSubRef.current = null
        return
      }

      const sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 3000,
          distanceInterval: 5,
        },
        (loc) => {
          if (!active) return
          setGpsState((prev) => {
            const nextState = accumulateGpsSample(prev, {
              latitude: loc.coords.latitude,
              longitude: loc.coords.longitude,
              accuracyMeters: loc.coords.accuracy,
              timestampMs: loc.timestamp,
            })

            const crossed = detectCrossedSplits(
              prev.totalMeters,
              nextState.totalMeters,
              distanceUnit
            )
            if (crossed.length > 0) {
              const splitNum = crossed[crossed.length - 1]
              const unitName = distanceUnit === 'mi' ? 'mile' : 'kilometer'
              const pace = computeAvgPaceSecPerKm(nextState.totalMeters, elapsedRef.current)
              const paceText = pace ? ` Average pace ${formatPace(pace, distanceUnit)}.` : ''
              speakCue(`${splitNum} ${unitName} complete.${paceText}`)
            } else {
              const nowMs = Date.now()
              const rollingPace = computeRollingPaceSecPerKm(nextState)
              const guidance = evaluatePaceZoneGuidance(
                rollingPace,
                currentRef.current?.targetPaceRange
              )
              if (guidance && guidance !== 'on_target' && nowMs - lastPaceNudgeMsRef.current > 45_000) {
                lastPaceNudgeMsRef.current = nowMs
                speakCue(
                  guidance === 'too_fast'
                    ? 'Ease back slightly to stay in your target pace.'
                    : 'Pick up the pace slightly if it feels comfortable.'
                )
              }
            }

            return nextState
          })
        }
      )

      if (!active) {
        sub.remove()
      } else {
        gpsSubRef.current = sub
      }
    }

    syncGpsWatcher().catch(() => {})

    return () => {
      active = false
      gpsSubRef.current?.remove()
      gpsSubRef.current = null
    }
  }, [gpsEnabled, demoSimulated, timerState.status])

  async function toggleGps() {
    setGpsNote('')
    if (gpsEnabled) {
      setGpsEnabled(false)
      return
    }
    try {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== 'granted') {
        setGpsNote('Location permission denied — continuing in timer mode.')
        return
      }
      setGpsEnabled(true)
    } catch {
      setGpsNote('GPS unavailable — continuing in timer mode.')
    }
  }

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
        announceStep(stepObj)
      }
      return updated
    })
  }

  function handleSimulateGpsRun() {
    setGpsNote('Simulated ~1.8 km dev park loop')
    setGpsEnabled(true)
    setDemoSimulated(true)
    setGpsState(buildDemoParkLoopGpsState(Date.now()))
  }

  function handleExitPress() {
    if (timerState.totalElapsedSeconds > 10) {
      Alert.alert(
        'End workout early?',
        'Your current run progress will not be saved.',
        [
          { text: 'Keep running', style: 'cancel' },
          { text: 'End workout', style: 'destructive', onPress: onExit },
        ]
      )
      return
    }
    onExit()
  }

  const roundedDistanceMeters =
    gpsState.totalMeters > 0 ? Math.round(gpsState.totalMeters) : undefined
  const effectiveElapsedSeconds = demoSimulated
    ? Math.max(timerState.totalElapsedSeconds, 660)
    : timerState.totalElapsedSeconds
  const avgPaceSecPerKm = roundedDistanceMeters
    ? computeAvgPaceSecPerKm(roundedDistanceMeters, effectiveElapsedSeconds)
    : undefined
  const rollingPace = computeRollingPaceSecPerKm(gpsState)
  const paceGuidance = evaluatePaceZoneGuidance(
    rollingPace ?? avgPaceSecPerKm,
    current?.targetPaceRange
  )

  if (timerState.status === 'completed') {
    return (
      <View style={styles.root}>
        <View style={styles.completedCard}>
          <Text style={styles.eyebrow}>WORKOUT COMPLETE</Text>
          <Text style={styles.title}>{workout.title}</Text>
          <Text style={styles.subtitle}>
            Planned {workout.durationMinutes} min · Active time{' '}
            {formatClock(timerState.totalElapsedSeconds)}. Every run counts.
          </Text>

          {gpsState.routePoints.length >= 2 ? (
            <RoutePreview points={gpsState.routePoints} width={260} height={110} />
          ) : null}

          {roundedDistanceMeters ? (
            <View style={styles.metricsRow}>
              <View style={styles.metricPill}>
                <Text style={styles.metricValue}>
                  {formatDistance(roundedDistanceMeters, distanceUnit)}
                </Text>
                <Text style={styles.metricLabel}>Distance</Text>
              </View>
              <View style={styles.metricPill}>
                <Text style={styles.metricValue}>{formatPace(avgPaceSecPerKm, distanceUnit)}</Text>
                <Text style={styles.metricLabel}>Avg pace</Text>
              </View>
            </View>
          ) : null}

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

          <Pressable
            style={styles.cta}
            onPress={() =>
              onComplete(workout, effort, {
                distanceMeters: roundedDistanceMeters,
                avgPaceSecPerKm,
                routePoints: gpsState.routePoints.length >= 2 ? gpsState.routePoints : undefined,
              })
            }
          >
            <Text style={styles.ctaText}>Finish</Text>
          </Pressable>
        </View>
      </View>
    )
  }

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={handleExitPress}>
          <Text style={styles.backText}>Back</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Today’s run</Text>
        <View style={styles.headerActions}>
          <Pressable
            style={[styles.modeChip, gpsEnabled && styles.modeChipActive]}
            onPress={toggleGps}
          >
            <Text style={styles.modeChipText}>
              {gpsEnabled ? (demoSimulated ? 'Demo GPS' : 'GPS on') : 'GPS off'}
            </Text>
          </Pressable>
          <Pressable onPress={() => setVoiceEnabled((v) => !v)}>
            <Text style={styles.backText}>{voiceEnabled ? 'Voice on' : 'Muted'}</Text>
          </Pressable>
        </View>
      </View>

      {gpsNote ? <Text style={styles.gpsNote}>{gpsNote}</Text> : null}

      <View style={styles.stepCard}>
        <Text style={styles.stepProgress}>
          Step {timerState.stepIndex + 1} of {workout.steps.length}
        </Text>
        <Text style={styles.stepTitle}>{current?.label ?? 'Easy Run'}</Text>
        <Text style={styles.timer}>{formatClock(timerState.stepRemainingSeconds)}</Text>
        {current?.targetPaceRange ? (
          <Text style={styles.targetPace}>
            Target pace: {formatPaceRange(current.targetPaceRange, distanceUnit)}
            {gpsEnabled && paceGuidance
              ? paceGuidance === 'on_target'
                ? ' · On pace'
                : paceGuidance === 'too_fast'
                ? ' · Ease back'
                : ' · Push slightly'
              : ''}
          </Text>
        ) : null}
        <Text style={styles.cueNote}>
          {current?.note ?? current?.effortCue ?? (current?.type === 'run' ? 'Time to run' : 'Follow the plan.')}
        </Text>
      </View>

      {gpsEnabled && (
        <View style={styles.metricsRow}>
          <View style={styles.metricPill}>
            <Text style={styles.metricValue}>
              {formatDistance(gpsState.totalMeters, distanceUnit)}
            </Text>
            <Text style={styles.metricLabel}>Distance</Text>
          </View>
          <View style={styles.metricPill}>
            <Text style={styles.metricValue}>{formatPace(avgPaceSecPerKm, distanceUnit)}</Text>
            <Text style={styles.metricLabel}>Avg pace</Text>
          </View>
        </View>
      )}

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
        {__DEV__ && (
          <Pressable style={styles.devBtn} onPress={handleSimulateGpsRun}>
            <Text style={styles.devBtnText}>Simulate GPS run (dev)</Text>
          </Pressable>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, padding: spacing.lg, justifyContent: 'space-between' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  backText: { ...typography.caption, color: colors.textMuted },
  headerTitle: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
  modeChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.small,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  modeChipActive: {
    borderColor: colors.textPrimary,
    backgroundColor: '#F6FBE0',
  },
  modeChipText: { ...typography.caption, fontWeight: '600', color: colors.textPrimary },
  gpsNote: { ...typography.caption, color: colors.warning, textAlign: 'center' },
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
  targetPace: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.success,
    marginBottom: spacing.xs,
  },
  metricsRow: { flexDirection: 'row', gap: spacing.sm },
  metricPill: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  metricValue: { ...typography.h2, color: colors.textPrimary },
  metricLabel: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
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
  devBtn: {
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  devBtnText: {
    ...typography.caption,
    color: colors.textMuted,
    textDecorationLine: 'underline',
  },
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
