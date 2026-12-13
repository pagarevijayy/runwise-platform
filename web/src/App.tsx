import { useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { formatPaceRange } from '@api/paceZones.ts'
import {
  formatFriendlyDate,
  generateTrainingPlan,
  getMonthCalendarCells,
  getPlanMonths,
  toIsoDate,
} from '@api/planGenerator.ts'
import type {
  DistanceUnit,
  GoalOption,
  PaymentFlags,
  RunningLevel,
  WeekdayKey,
  Workout,
  WorkoutStep,
} from '@api/types.ts'
import { AuthModal } from './components/AuthModal'
import { trackWebEvent } from './lib/analytics'
import {
  getWebEnvPaymentFlags,
  resolveWebPaymentFlags,
  runWebUpiCheckout,
} from './lib/payments'
import { supabase } from './lib/supabase'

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

function stepColorClass(step: WorkoutStep): string {
  if (step.type === 'walk' || step.type === 'recover' || step.zone === 'walk') return 'seg-walk'
  if (step.zone === 'tempo' || step.zone === 'interval' || step.zone === 'steady') {
    return 'seg-quality'
  }
  return 'seg-easy'
}

export function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [runningLevel, setRunningLevel] = useState<RunningLevel>('cant_run')
  const [goal, setGoal] = useState<GoalOption>('first_5k')
  const [daysPerWeek, setDaysPerWeek] = useState<2 | 3 | 4>(3)
  const [preferredDays, setPreferredDays] = useState<WeekdayKey[]>(['tue', 'thu', 'sat'])
  const [benchmark5kMins, setBenchmark5kMins] = useState('')
  const [targetRaceDate, setTargetRaceDate] = useState('')
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>('km')

  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar')
  const [monthIdx, setMonthIdx] = useState(0)
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(null)
  const [paymentFlags, setPaymentFlags] = useState<PaymentFlags>(() => getWebEnvPaymentFlags())
  const [hasEntitlement, setHasEntitlement] = useState(false)
  const [saving, setSaving] = useState(false)
  const [paying, setPaying] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    resolveWebPaymentFlags().then(setPaymentFlags)
    trackWebEvent('web_plan_previewed', 'anon_web')

    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null))
    const { data: sub } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      if (event === 'SIGNED_IN' && next?.user?.id) {
        trackWebEvent('auth_completed', next.user.id)
      }
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const userId = session?.user?.id
    if (!userId || !supabase) return

    Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('entitlements').select('status, valid_until').eq('user_id', userId).maybeSingle(),
    ]).then(([profRes, entRes]) => {
      const p = profRes.data
      if (p) {
        if (p.running_level) setRunningLevel(p.running_level as RunningLevel)
        if (p.goal) setGoal(p.goal as GoalOption)
        if (p.days_per_week === 2 || p.days_per_week === 3 || p.days_per_week === 4) {
          setDaysPerWeek(p.days_per_week)
        }
        if (Array.isArray(p.preferred_days) && p.preferred_days.length > 0) {
          setPreferredDays(p.preferred_days as WeekdayKey[])
        }
        if (typeof p.benchmark_5k_seconds === 'number') {
          setBenchmark5kMins(String(Math.round(p.benchmark_5k_seconds / 60)))
        }
        if (p.target_race_date) setTargetRaceDate(p.target_race_date)
        if (p.distance_unit === 'mi' || p.distance_unit === 'km') {
          setDistanceUnit(p.distance_unit)
        }
      }
      const ent = entRes.data
      if (
        ent?.status === 'active' &&
        (!ent.valid_until || new Date(ent.valid_until).getTime() > Date.now())
      ) {
        setHasEntitlement(true)
      }
    })
  }, [session?.user?.id])

  const benchmark5kSeconds = useMemo(() => {
    const mins = Number(benchmark5kMins.trim())
    return Number.isFinite(mins) && mins >= 12 && mins <= 90 ? Math.round(mins * 60) : undefined
  }, [benchmark5kMins])

  const cleanRaceDate = useMemo(
    () => (/^\d{4}-\d{2}-\d{2}$/.test(targetRaceDate.trim()) ? targetRaceDate.trim() : undefined),
    [targetRaceDate]
  )

  const plan = useMemo(() => {
    const uid = session?.user?.id ?? 'preview'
    return generateTrainingPlan(uid, runningLevel, {
      planId: `plan-${goal}-${uid.slice(0, 8)}`,
      goal,
      daysPerWeek,
      preferredDays,
      startDate: toIsoDate(),
      targetRaceDate: cleanRaceDate,
      benchmark5kSeconds,
    })
  }, [session?.user?.id, runningLevel, goal, daysPerWeek, preferredDays, cleanRaceDate, benchmark5kSeconds])

  const months = useMemo(() => getPlanMonths(plan), [plan])
  const activeMonth = months[Math.min(monthIdx, Math.max(0, months.length - 1))]
  const cells = useMemo(() => {
    if (!activeMonth) return []
    return getMonthCalendarCells(plan, new Set(), activeMonth.year, activeMonth.monthZeroIndexed)
  }, [plan, activeMonth])

  const selectedWorkout: Workout | undefined = useMemo(
    () => plan.workouts.find((w) => w.id === selectedWorkoutId) ?? plan.workouts[0],
    [plan.workouts, selectedWorkoutId]
  )

  function toggleWeekday(day: WeekdayKey) {
    setPreferredDays((prev) => {
      if (prev.includes(day)) return prev.length > 1 ? prev.filter((d) => d !== day) : prev
      return [...prev, day]
    })
  }

  async function savePlanToSupabase(userId: string) {
    if (!supabase) return
    setSaving(true)
    setErrorMsg('')
    setStatusMsg('')
    try {
      const userEmail = session?.user?.email ?? null
      await supabase.from('profiles').upsert({
        id: userId,
        email: userEmail,
        running_level: runningLevel,
        goal,
        days_per_week: daysPerWeek,
        preferred_days: preferredDays,
        distance_unit: distanceUnit,
        benchmark_5k_seconds: benchmark5kSeconds ?? null,
        target_race_date: cleanRaceDate ?? null,
        updated_at: new Date().toISOString(),
      })

      await supabase.from('plans').upsert({
        id: plan.id,
        user_id: userId,
        goal: plan.goal,
        running_level: plan.runningLevel,
        days_per_week: plan.daysPerWeek,
        start_date: plan.startDate,
        target_race_date: cleanRaceDate ?? null,
        status: plan.status,
        current_week: plan.currentWeek,
        weeks_total: plan.weeksTotal,
      })

      trackWebEvent('web_plan_saved', userId, { goal, days_per_week: daysPerWeek })
      setStatusMsg('Plan saved! Sign into the RunWise mobile app with this email to start running.')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save plan.')
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveAction() {
    if (!session?.user?.id) {
      setAuthOpen(true)
      return
    }
    await savePlanToSupabase(session.user.id)
  }

  async function handleUpiUpgrade() {
    if (!session?.user?.id) {
      setAuthOpen(true)
      return
    }
    setPaying(true)
    setErrorMsg('')
    trackWebEvent('paywall_viewed', session.user.id, { amount_inr: paymentFlags.amountInr })
    try {
      const result = await runWebUpiCheckout({
        userId: session.user.id,
        email: session.user.email ?? undefined,
        flags: paymentFlags,
      })
      if (result.unlocked) {
        setHasEntitlement(true)
        trackWebEvent('upi_payment_succeeded', session.user.id, {
          amount_inr: paymentFlags.amountInr,
        })
        setStatusMsg('RunWise Pro unlocked via UPI! Ready in your mobile app.')
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'UPI checkout failed.')
    } finally {
      setPaying(false)
    }
  }

  return (
    <div className="page">
      <header className="topbar">
        <a className="brand" href="https://runwise.co.in">
          <span className="brand-mark">R</span>
          <span>RunWise</span>
        </a>
        <div className="top-actions">
          {session?.user ? (
            <>
              <span className="user-pill">{session.user.email}</span>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => supabase?.auth.signOut()}
              >
                Sign out
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-dark" onClick={() => setAuthOpen(true)}>
              Sign in
            </button>
          )}
        </div>
      </header>

      <section className="hero-intro">
        <p className="eyebrow">PERSONALIZED TRAINING PLANNER</p>
        <h1>Build your running plan in 30 seconds.</h1>
        <p>
          Preview your personalized schedule, target pace zones, and calendar—then sync straight to
          the RunWise mobile app for guided audio &amp; GPS workouts.
        </p>
      </section>

      <main className="layout">
        <section className="card">
          <h2>Your runner setup</h2>

          <div className="field">
            <span className="field-label">Current level</span>
            <div className="chips">
              {LEVELS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={`chip ${runningLevel === item.value ? 'active' : ''}`}
                  onClick={() => setRunningLevel(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">Goal</span>
            <div className="chips">
              {GOALS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={`chip ${goal === item.value ? 'active' : ''}`}
                  onClick={() => setGoal(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">Runs per week</span>
            <div className="chips">
              {([2, 3, 4] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`chip ${daysPerWeek === n ? 'active' : ''}`}
                  onClick={() => setDaysPerWeek(n)}
                >
                  {n} days
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">
              Preferred run days ({preferredDays.length}/{daysPerWeek})
            </span>
            <div className="day-dots">
              {WEEKDAYS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  className={`day-dot ${preferredDays.includes(d.key) ? 'active' : ''}`}
                  onClick={() => toggleWeekday(d.key)}
                >
                  {d.short}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="field-label">Recent 5K time (optional, minutes)</label>
            <input
              className="input"
              type="number"
              min={12}
              max={90}
              value={benchmark5kMins}
              onChange={(e) => setBenchmark5kMins(e.target.value)}
              placeholder="e.g. 32 (blank for talk-test)"
            />
          </div>

          <div className="field">
            <label className="field-label">Target race date (optional)</label>
            <input
              className="input"
              type="date"
              value={targetRaceDate}
              onChange={(e) => setTargetRaceDate(e.target.value)}
            />
          </div>

          <div className="field">
            <span className="field-label">Units</span>
            <div className="chips">
              {(['km', 'mi'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  className={`chip ${distanceUnit === u ? 'active' : ''}`}
                  onClick={() => setDistanceUnit(u)}
                >
                  {u.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-lime"
            onClick={handleSaveAction}
            disabled={saving}
          >
            {saving
              ? 'Saving…'
              : session?.user
              ? 'Sync plan to mobile app'
              : 'Save plan & sync to mobile'}
          </button>

          {paymentFlags.enabled && !hasEntitlement ? (
            <button
              type="button"
              className="btn btn-dark"
              style={{ width: '100%', marginTop: 10 }}
              onClick={handleUpiUpgrade}
              disabled={paying}
            >
              {paying
                ? 'Opening UPI…'
                : `Unlock RunWise Pro · ₹${paymentFlags.amountInr}/mo (UPI)`}
            </button>
          ) : null}

          {hasEntitlement ? (
            <div className="status-banner">RunWise Pro Active</div>
          ) : null}
          {statusMsg ? <div className="status-banner">{statusMsg}</div> : null}
          {errorMsg ? <p className="error-text">{errorMsg}</p> : null}
        </section>

        <section className="card">
          <div className="plan-head">
            <div>
              <p className="eyebrow">
                {plan.weeksTotal}-WEEK {plan.planLabel.toUpperCase()} · {plan.workouts.length}{' '}
                WORKOUTS
                {plan.weeksToRace ? ` · ${plan.weeksToRace}W TO RACE` : ''}
              </p>
              <h2 style={{ margin: 0 }}>Your personalized schedule</h2>
            </div>
            <div className="seg">
              <button
                type="button"
                className={viewMode === 'calendar' ? 'active' : ''}
                onClick={() => setViewMode('calendar')}
              >
                Calendar
              </button>
              <button
                type="button"
                className={viewMode === 'list' ? 'active' : ''}
                onClick={() => setViewMode('list')}
              >
                Weeks
              </button>
            </div>
          </div>

          {viewMode === 'calendar' && activeMonth ? (
            <div>
              <div className="cal-head">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setMonthIdx((i) => Math.max(0, i - 1))}
                  disabled={monthIdx === 0}
                >
                  ‹ Prev
                </button>
                <strong>{activeMonth.label}</strong>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setMonthIdx((i) => Math.min(months.length - 1, i + 1))}
                  disabled={monthIdx >= months.length - 1}
                >
                  Next ›
                </button>
              </div>
              <div className="cal-grid">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                  <div key={`${d}-${i}`} className="cal-dow">
                    {d}
                  </div>
                ))}
                {cells.map((cell) => {
                  if (cell.status === 'empty') return <div key={cell.key} />
                  const isSel = Boolean(cell.workout && selectedWorkout?.id === cell.workout.id)
                  const numClass = [
                    'cal-num',
                    cell.status === 'scheduled' ? 'scheduled' : '',
                    cell.status === 'quality' ? 'quality' : '',
                    cell.status === 'race' ? 'race' : '',
                    cell.isToday ? 'today' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')

                  return (
                    <button
                      key={cell.key}
                      type="button"
                      className={`cal-cell ${cell.workout ? 'clickable' : ''} ${isSel ? 'selected' : ''}`}
                      onClick={() => cell.workout && setSelectedWorkoutId(cell.workout.id)}
                    >
                      <span className={numClass}>{cell.dayOfMonth}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="week-list">
              {Array.from({ length: plan.weeksTotal }, (_, idx) => idx + 1).map((weekNum) => (
                <div key={weekNum} className="week-block">
                  <strong>Week {weekNum}</strong>
                  {plan.workouts
                    .filter((w) => w.weekNumber === weekNum)
                    .map((w) => (
                      <div
                        key={w.id}
                        className="week-row"
                        onClick={() => setSelectedWorkoutId(w.id)}
                      >
                        <div>
                          <div style={{ fontWeight: 600 }}>{w.title}</div>
                          <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                            {formatFriendlyDate(w.scheduledDate)} · {w.sessionType}
                          </div>
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--success)' }}>
                          {w.durationMinutes} min
                        </span>
                      </div>
                    ))}
                </div>
              ))}
            </div>
          )}

          {selectedWorkout ? (
            <div className="detail-card">
              <p className="eyebrow">
                WEEK {selectedWorkout.weekNumber} ·{' '}
                {formatFriendlyDate(selectedWorkout.scheduledDate)} ·{' '}
                {selectedWorkout.sessionType.toUpperCase()}
              </p>
              <h3 style={{ margin: '0 0 4px' }}>
                {selectedWorkout.title} ({selectedWorkout.durationMinutes} min)
              </h3>
              <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>
                {selectedWorkout.coachWhy}
              </p>

              <div className="timeline">
                {selectedWorkout.steps.map((st) => (
                  <div
                    key={st.id}
                    className={stepColorClass(st)}
                    style={{ flex: Math.max(1, st.durationMinutes) }}
                    title={`${st.label} (${st.durationMinutes} min)`}
                  />
                ))}
              </div>

              <ul className="step-list">
                {selectedWorkout.steps.map((st) => {
                  const pace = formatPaceRange(st.targetPaceRange, distanceUnit)
                  return (
                    <li key={st.id}>
                      <span>
                        <strong>{st.label}</strong>
                        {pace ? ` · ${pace}` : st.effortCue ? ` · ${st.effortCue}` : ''}
                      </span>
                      <strong>{st.durationMinutes} min</strong>
                    </li>
                  )
                })}
              </ul>
            </div>
          ) : null}
        </section>
      </main>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(uid) => {
          setAuthOpen(false)
          savePlanToSupabase(uid)
        }}
      />
    </div>
  )
}
