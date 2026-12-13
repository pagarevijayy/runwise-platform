import React, { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import type { Session } from '@supabase/supabase-js'
import { generateTrainingPlan, getNextWorkout } from '../api/src/planGenerator.ts'
import { DEFAULT_PAYMENT_FLAGS, isWorkoutPaywalled } from '../api/src/payments.ts'
import type { PaymentFlags, ProgressEntry, Workout } from '../api/src/types.ts'
import { getEnvPaymentFlags, resolvePaymentFlags } from './src/lib/paymentsClient'
import {
  EMPTY_APP_STATE,
  loadUserAppState,
  saveLocalAppState,
  saveUserOnboardingToRemote,
  syncProgressToRemote,
  type PersistedAppState,
  type UserSetup,
} from './src/lib/storage'
import { supabase } from './src/lib/supabase'
import { AuthScreen } from './src/screens/AuthScreen'
import { HomeScreen } from './src/screens/HomeScreen'
import { OnboardingScreen } from './src/screens/OnboardingScreen'
import { PaymentsModal } from './src/screens/PaymentsModal'
import { ProgressScreen } from './src/screens/ProgressScreen'
import { WorkoutScreen } from './src/screens/WorkoutScreen'
import { colors, spacing, typography } from './src/theme/tokens'

type Tab = 'today' | 'plan' | 'progress'

export default function App() {
  const [authChecked, setAuthChecked] = useState(false)
  const [session, setSession] = useState<Session | null>(null)
  const [hydrating, setHydrating] = useState(false)
  const [appState, setAppState] = useState<PersistedAppState>(EMPTY_APP_STATE)
  const [paymentFlags, setPaymentFlags] = useState<PaymentFlags>(() => getEnvPaymentFlags())
  const [tab, setTab] = useState<Tab>('today')
  const [activeWorkout, setActiveWorkout] = useState<Workout | null>(null)
  const [paywallVisible, setPaywallVisible] = useState(false)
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

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (!nextSession) {
        setAppState(EMPTY_APP_STATE)
        setActiveWorkout(null)
        setTab('today')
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
    return generateTrainingPlan(
      appState.setup.userId,
      appState.setup.runningLevel,
      `plan-${appState.setup.userId.slice(0, 8)}`
    )
  }, [appState.setup])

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

  async function handleOnboardingComplete(setup: UserSetup) {
    await persist({ ...appState, setup })
    saveUserOnboardingToRemote(setup).catch(() => {})
  }

  function handleStartWorkout(workout: Workout) {
    if (
      isWorkoutPaywalled(
        appState.progress.length,
        appState.hasActiveEntitlement,
        paymentFlags
      )
    ) {
      setPendingWorkout(workout)
      setPaywallVisible(true)
      return
    }
    setActiveWorkout(workout)
  }

  async function handleWorkoutCompleted(workout: Workout) {
    const entry: ProgressEntry = {
      id: `prog_${Date.now()}`,
      userId: session?.user?.id ?? appState.setup?.userId ?? 'local',
      completedAt: new Date().toISOString(),
      workoutId: workout.id,
      workoutTitle: workout.title,
      durationMinutes: workout.durationMinutes,
      status: 'completed',
    }
    const updated: PersistedAppState = {
      ...appState,
      progress: [entry, ...appState.progress],
    }
    await persist(updated)
    syncProgressToRemote(entry).catch(() => {})
    setActiveWorkout(null)
    setTab('progress')
  }

  async function handleUnlocked() {
    await persist({ ...appState, hasActiveEntitlement: true })
    setPaywallVisible(false)
    if (pendingWorkout) {
      setActiveWorkout(pendingWorkout)
      setPendingWorkout(null)
    }
  }

  async function handleSignOut() {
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
          onComplete={handleOnboardingComplete}
        />
      ) : activeWorkout ? (
        <WorkoutScreen
          workout={activeWorkout}
          onComplete={handleWorkoutCompleted}
          onExit={() => setActiveWorkout(null)}
        />
      ) : (
        <View style={styles.shell}>
          <View style={styles.main}>
            {tab === 'progress' ? (
              <ProgressScreen
                entries={appState.progress}
                hasEntitlement={appState.hasActiveEntitlement}
                paymentsEnabled={paymentFlags.enabled}
                userEmail={activeUser?.email ?? appState.setup.email}
                onSignOut={handleSignOut}
              />
            ) : (
              <HomeScreen
                mode={tab}
                plan={plan}
                nextWorkout={nextWorkout}
                completedIds={completedIds}
                appleWatch={appState.setup.appleWatch}
                onStartWorkout={handleStartWorkout}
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
