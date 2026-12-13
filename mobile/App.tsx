import React, { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import type { Session } from '@supabase/supabase-js'
import { generateTrainingPlan, getNextWorkout } from '../api/src/planGenerator.ts'
import { DEFAULT_PAYMENT_FLAGS, isWorkoutPaywalled } from '../api/src/payments.ts'
import type {
  EffortRating,
  PaymentFlags,
  ProgressEntry,
  Workout,
  WorkoutOverride,
} from '../api/src/types.ts'
import { trackEvent } from './src/lib/analytics'
import { getEnvPaymentFlags, resolvePaymentFlags } from './src/lib/paymentsClient'
import {
  deleteWorkoutOverrideFromRemote,
  EMPTY_APP_STATE,
  loadUserAppState,
  saveLocalAppState,
  saveUserProfileToRemote,
  saveWorkoutOverrideToRemote,
  syncProgressToRemote,
  type PersistedAppState,
  type UserSetup,
} from './src/lib/storage'
import { supabase } from './src/lib/supabase'
import { AuthScreen } from './src/screens/AuthScreen'
import { HomeScreen } from './src/screens/HomeScreen'
import { OnboardingScreen } from './src/screens/OnboardingScreen'
import { PaymentsModal } from './src/screens/PaymentsModal'
import { ProfileScreen } from './src/screens/ProfileScreen'
import { ProgressScreen } from './src/screens/ProgressScreen'
import { RescheduleModal } from './src/screens/RescheduleModal'
import { WorkoutDetailModal } from './src/screens/WorkoutDetailModal'
import { WorkoutScreen, type WorkoutCompletionMetrics } from './src/screens/WorkoutScreen'
import { colors, spacing, typography } from './src/theme/tokens'

type Tab = 'today' | 'plan' | 'progress'

function getInitials(name?: string, email?: string): string {
  const source = name?.trim() || email?.trim() || 'RW'
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return source.slice(0, 2).toUpperCase()
}

export default function App() {
  const [authChecked, setAuthChecked] = useState(false)
  const [session, setSession] = useState<Session | null>(null)
  const [hydrating, setHydrating] = useState(false)
  const [appState, setAppState] = useState<PersistedAppState>(EMPTY_APP_STATE)
  const [paymentFlags, setPaymentFlags] = useState<PaymentFlags>(() => getEnvPaymentFlags())
  const [tab, setTab] = useState<Tab>('today')
  const [planView, setPlanView] = useState<'list' | 'calendar'>('list')
  const [activeWorkout, setActiveWorkout] = useState<Workout | null>(null)
  const [paywallVisible, setPaywallVisible] = useState(false)
  const [profileVisible, setProfileVisible] = useState(false)
  const [detailWorkout, setDetailWorkout] = useState<Workout | null>(null)
  const [managingWorkout, setManagingWorkout] = useState<Workout | null>(null)
  const [pendingWorkout, setPendingWorkout] = useState<Workout | null>(null)

  useEffect(() => {
    resolvePaymentFlags().then((flags) => setPaymentFlags(flags ?? DEFAULT_PAYMENT_FLAGS))

    if (!supabase) {
      setAuthChecked(true)
      return
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null)
      setAuthChecked(true)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      if (event === 'SIGNED_IN' && nextSession?.user?.id) {
        trackEvent('auth_completed', nextSession.user.id)
      }
      if (!nextSession) {
        setAppState(EMPTY_APP_STATE)
        setActiveWorkout(null)
        setProfileVisible(false)
        setDetailWorkout(null)
        setManagingWorkout(null)
        setTab('today')
        setPlanView('list')
      }
    })

    return () => {
      sub.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    const userId = session?.user?.id
    if (!userId) return

    setHydrating(true)
    Promise.all([loadUserAppState(userId), resolvePaymentFlags()])
      .then(([saved, flags]) => {
        setAppState(saved)
        setPaymentFlags(flags ?? DEFAULT_PAYMENT_FLAGS)
      })
      .finally(() => setHydrating(false))
  }, [session?.user?.id])

  const plan = useMemo(() => {
    if (!appState.setup) return null
    return generateTrainingPlan(appState.setup.userId, appState.setup.runningLevel, {
      planId: `plan-${appState.setup.goal}-${appState.setup.userId.slice(0, 8)}`,
      goal: appState.setup.goal,
      daysPerWeek: appState.setup.daysPerWeek,
      preferredDays: appState.setup.preferredDays,
      startDate: appState.setup.planStartDate,
      targetRaceDate: appState.setup.targetRaceDate,
      benchmark5kSeconds: appState.setup.benchmark5kSeconds,
      progressLogs: appState.progress,
      overrides: appState.overrides,
    })
  }, [appState.setup, appState.progress, appState.overrides])

  const completedIds = useMemo(
    () => new Set(appState.progress.map((entry) => entry.workoutId)),
    [appState.progress]
  )

  const nextWorkout = useMemo(
    () => (plan ? getNextWorkout(plan, completedIds) : null),
    [plan, completedIds]
  )

  async function persist(nextState: PersistedAppState) {
    const userId = session?.user?.id ?? 'local'
    setAppState(nextState)
    await saveLocalAppState(userId, nextState)
  }

  async function handleSaveSetup(setup: UserSetup) {
    const isOnboarding = !appState.setup
    await persist({ ...appState, setup })
    saveUserProfileToRemote(setup).catch(() => {})
    if (isOnboarding) {
      trackEvent('onboarding_completed', setup.userId, {
        goal: setup.goal,
        running_level: setup.runningLevel,
        apple_watch: setup.appleWatch,
        days_per_week: setup.daysPerWeek,
      })
    }
  }

  function handleStartWorkout(workout: Workout) {
    const uid = session?.user?.id ?? appState.setup?.userId ?? 'local'
    if (
      isWorkoutPaywalled(
        appState.progress.length,
        appState.hasActiveEntitlement,
        paymentFlags
      )
    ) {
      setPendingWorkout(workout)
      setPaywallVisible(true)
      trackEvent('paywall_viewed', uid, { workout_id: workout.id })
      return
    }
    trackEvent('workout_started', uid, {
      workout_id: workout.id,
      week_number: workout.weekNumber,
    })
    setActiveWorkout(workout)
  }

  async function handleRescheduleDate(workoutId: string, isoDate: string) {
    const override: WorkoutOverride = {
      workoutId,
      status: 'scheduled',
      scheduledDate: isoDate,
    }
    const nextOverrides = { ...appState.overrides, [workoutId]: override }
    setManagingWorkout(null)
    await persist({ ...appState, overrides: nextOverrides })
    saveWorkoutOverrideToRemote(session?.user?.id ?? appState.setup?.userId ?? 'local', override).catch(() => {})
  }

  async function handleSkipWorkout(workoutId: string) {
    const override: WorkoutOverride = {
      workoutId,
      status: 'skipped',
    }
    const nextOverrides = { ...appState.overrides, [workoutId]: override }
    setManagingWorkout(null)
    await persist({ ...appState, overrides: nextOverrides })
    saveWorkoutOverrideToRemote(session?.user?.id ?? appState.setup?.userId ?? 'local', override).catch(() => {})
  }

  async function handleRestoreWorkout(workoutId: string) {
    const nextOverrides = { ...appState.overrides }
    delete nextOverrides[workoutId]
    setManagingWorkout(null)
    await persist({ ...appState, overrides: nextOverrides })
    deleteWorkoutOverrideFromRemote(session?.user?.id ?? appState.setup?.userId ?? 'local', workoutId).catch(() => {})
  }

  async function handleWorkoutCompleted(
    workout: Workout,
    effort?: EffortRating,
    metrics?: WorkoutCompletionMetrics
  ) {
    const uid = session?.user?.id ?? appState.setup?.userId ?? 'local'
    const entry: ProgressEntry = {
      id: `prog_${Date.now()}`,
      userId: uid,
      completedAt: new Date().toISOString(),
      workoutId: workout.id,
      workoutTitle: workout.title,
      durationMinutes: workout.durationMinutes,
      status: 'completed',
      effort,
      distanceMeters: metrics?.distanceMeters,
      avgPaceSecPerKm: metrics?.avgPaceSecPerKm,
      routePoints: metrics?.routePoints,
    }
    const updated: PersistedAppState = {
      ...appState,
      progress: [entry, ...appState.progress],
    }
    await persist(updated)
    syncProgressToRemote(entry).catch(() => {})
    trackEvent('workout_completed', uid, {
      workout_id: workout.id,
      duration_minutes: workout.durationMinutes,
      effort,
      gps_enabled: Boolean(metrics?.distanceMeters),
      distance_meters: metrics?.distanceMeters,
    })
    setActiveWorkout(null)
    setTab('progress')
  }

  async function handleUnlocked() {
    const uid = session?.user?.id ?? appState.setup?.userId ?? 'local'
    await persist({ ...appState, hasActiveEntitlement: true })
    trackEvent('upi_payment_succeeded', uid, { amount_inr: paymentFlags.amountInr })
    setPaywallVisible(false)
    if (pendingWorkout) {
      setActiveWorkout(pendingWorkout)
      setPendingWorkout(null)
    }
  }

  async function handleSignOut() {
    setProfileVisible(false)
    if (supabase) {
      await supabase.auth.signOut()
    }
    setSession(null)
    setAppState(EMPTY_APP_STATE)
  }

  if (!authChecked || hydrating) {
    return (
      <SafeAreaView style={styles.loadingRoot}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={colors.textPrimary} />
      </SafeAreaView>
    )
  }

  if (supabase && !session) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar style="dark" />
        <AuthScreen />
      </SafeAreaView>
    )
  }

  const activeUser = session?.user
  const activeUserId = activeUser?.id ?? 'local'
  const activeUserName =
    typeof activeUser?.user_metadata?.name === 'string' ? activeUser.user_metadata.name : undefined

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      {!appState.setup || !plan ? (
        <OnboardingScreen
          userId={activeUserId}
          email={activeUser?.email ?? undefined}
          name={activeUserName}
          onComplete={handleSaveSetup}
        />
      ) : activeWorkout ? (
        <WorkoutScreen
          workout={activeWorkout}
          defaultVoiceEnabled={appState.setup.voiceCues}
          distanceUnit={appState.setup.distanceUnit}
          onComplete={handleWorkoutCompleted}
          onExit={() => setActiveWorkout(null)}
        />
      ) : (
        <View style={styles.shell}>
          <View style={styles.topBar}>
            <Text style={styles.brandWord}>RunWise</Text>
            <Pressable
              style={styles.avatarBtn}
              onPress={() => setProfileVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="Open profile"
            >
              <Text style={styles.avatarText}>
                {getInitials(appState.setup.name, activeUser?.email ?? appState.setup.email)}
              </Text>
            </Pressable>
          </View>

          <View style={styles.main}>
            {tab === 'progress' ? (
              <ProgressScreen
                entries={appState.progress}
                hasEntitlement={appState.hasActiveEntitlement}
                paymentsEnabled={paymentFlags.enabled}
                distanceUnit={appState.setup.distanceUnit}
                onGoToToday={() => setTab('today')}
              />
            ) : (
              <HomeScreen
                mode={tab}
                planView={planView}
                onChangePlanView={setPlanView}
                onOpenCalendar={() => {
                  setPlanView('calendar')
                  setTab('plan')
                }}
                plan={plan}
                nextWorkout={nextWorkout}
                completedIds={completedIds}
                appleWatch={appState.setup.appleWatch}
                distanceUnit={appState.setup.distanceUnit}
                onStartWorkout={handleStartWorkout}
                onOpenDetail={(w) => setDetailWorkout(w)}
                onManageWorkout={(w) => setManagingWorkout(w)}
              />
            )}
          </View>

          <View style={styles.tabbar}>
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'plan', label: 'Plan' },
                { id: 'progress', label: 'Progress' },
              ] as const
            ).map((item) => {
              const active = tab === item.id
              return (
                <Pressable
                  key={item.id}
                  style={styles.tabItem}
                  onPress={() => setTab(item.id)}
                >
                  <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              )
            })}
          </View>

          <ProfileScreen
            visible={profileVisible}
            setup={appState.setup}
            hasEntitlement={appState.hasActiveEntitlement}
            paymentsEnabled={paymentFlags.enabled}
            priceInr={paymentFlags.amountInr}
            onSave={handleSaveSetup}
            onOpenUpgrade={() => {
              setProfileVisible(false)
              setPaywallVisible(true)
            }}
            onSignOut={handleSignOut}
            onClose={() => setProfileVisible(false)}
          />

          <RescheduleModal
            workout={managingWorkout}
            onSelectDate={handleRescheduleDate}
            onSkip={handleSkipWorkout}
            onRestore={handleRestoreWorkout}
            onClose={() => setManagingWorkout(null)}
          />

          <WorkoutDetailModal
            workout={detailWorkout}
            distanceUnit={appState.setup.distanceUnit}
            isCompleted={Boolean(detailWorkout && completedIds.has(detailWorkout.id))}
            onStart={(w) => {
              setDetailWorkout(null)
              handleStartWorkout(w)
            }}
            onManage={(w) => {
              setDetailWorkout(null)
              setManagingWorkout(w)
            }}
            onClose={() => setDetailWorkout(null)}
          />

          <PaymentsModal
            visible={paywallVisible}
            userId={activeUserId}
            flags={paymentFlags}
            onUnlocked={handleUnlocked}
            onClose={() => {
              setPaywallVisible(false)
              setPendingWorkout(null)
            }}
          />
        </View>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  loadingRoot: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shell: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  brandWord: { ...typography.body, fontWeight: '700', color: colors.textPrimary },
  avatarBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatarText: { ...typography.caption, fontWeight: '700', color: colors.textPrimary },
  main: { flex: 1 },
  tabbar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
  },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: spacing.xs },
  tabLabel: { ...typography.caption, color: colors.textMuted },
  tabLabelActive: { color: colors.textPrimary, fontWeight: '700' },
})
