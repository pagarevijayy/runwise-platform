import React from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { formatPaceRange } from '../../../api/src/paceZones.ts'
import { formatFriendlyDate, getWeekCalendarStrip } from '../../../api/src/planGenerator.ts'
import type { DistanceUnit, TrainingPlan, Workout } from '../../../api/src/types.ts'
import { PlanCalendar } from '../components/PlanCalendar'
import { WorkoutStepTimeline } from '../components/WorkoutStepTimeline'
import { colors, radius, spacing, typography } from '../theme/tokens'

interface Props {
  mode: 'today' | 'plan'
  planView: 'list' | 'calendar'
  onChangePlanView: (view: 'list' | 'calendar') => void
  onOpenCalendar: () => void
  plan: TrainingPlan
  nextWorkout: Workout | null
  completedIds: Set<string>
  appleWatch: boolean
  distanceUnit: DistanceUnit
  onStartWorkout: (workout: Workout) => void
  onOpenDetail: (workout: Workout) => void
  onManageWorkout: (workout: Workout) => void
}

export function HomeScreen({
  mode,
  planView,
  onChangePlanView,
  onOpenCalendar,
  plan,
  nextWorkout,
  completedIds,
  appleWatch,
  distanceUnit,
  onStartWorkout,
  onOpenDetail,
  onManageWorkout,
}: Props) {
  const completedCount = completedIds.size
  const weekStrip = getWeekCalendarStrip(plan, completedIds)

  if (mode === 'plan') {
    const weeks = Array.from({ length: plan.weeksTotal }, (_, idx) => idx + 1)
    return (
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>
          {plan.weeksTotal}-WEEK {plan.planLabel.toUpperCase()} · {plan.daysPerWeek} DAYS/WK
        </Text>
        <Text style={styles.title}>Your plan</Text>
        <Text style={styles.subtitle}>
          {completedCount} of {plan.workouts.length} workouts completed
        </Text>

        <View style={styles.viewTabs}>
          {(
            [
              { id: 'list', label: 'List' },
              { id: 'calendar', label: 'Calendar' },
            ] as const
          ).map((item) => {
            const active = planView === item.id
            return (
              <Pressable
                key={item.id}
                style={[styles.viewTab, active && styles.viewTabActive]}
                onPress={() => onChangePlanView(item.id)}
              >
                <Text style={[styles.viewTabText, active && styles.viewTabTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            )
          })}
        </View>

        {planView === 'calendar' ? (
          <PlanCalendar
            plan={plan}
            completedIds={completedIds}
            onSelectWorkout={onOpenDetail}
          />
        ) : (
          <View style={styles.stack}>
          {weeks.map((weekNum) => {
            const weekWorkouts = plan.workouts.filter((w) => w.weekNumber === weekNum)
            const weekDone = weekWorkouts.filter((w) => completedIds.has(w.id)).length
            return (
              <View key={weekNum} style={styles.weekCard}>
                <View style={styles.weekHeader}>
                  <View style={styles.weekTitleRow}>
                    <Text style={styles.weekTitle}>Week {weekNum}</Text>
                    {weekNum === plan.currentWeek ? (
                      <Text style={styles.currentWeekPill}>CURRENT</Text>
                    ) : null}
                  </View>
                  <Text style={styles.weekMeta}>
                    {weekDone} / {weekWorkouts.length} done
                  </Text>
                </View>
                {weekWorkouts.map((w) => {
                  const done = completedIds.has(w.id)
                  const skipped = Boolean(w.isSkipped) && !done
                  return (
                    <View key={w.id} style={styles.planRow}>
                      <Pressable
                        style={styles.planInfo}
                        onPress={() => onOpenDetail(w)}
                      >
                        <Text
                          style={[
                            styles.planWorkoutTitle,
                            skipped && styles.skippedTitle,
                          ]}
                        >
                          {w.title}
                        </Text>
                        <Text style={styles.planWorkoutMeta}>
                          {w.scheduledDate ? `${formatFriendlyDate(w.scheduledDate)} · ` : ''}
                          {w.durationMinutes} min · {w.sessionType}
                        </Text>
                      </Pressable>

                      <View style={styles.rowActions}>
                        {!done && (
                          <Pressable
                            style={styles.moveBtn}
                            onPress={() => onManageWorkout(w)}
                          >
                            <Text style={styles.moveText}>
                              {skipped ? 'Restore' : 'Move'}
                            </Text>
                          </Pressable>
                        )}
                        <Pressable onPress={() => onStartWorkout(w)}>
                          <Text
                            style={[
                              styles.badge,
                              done && styles.badgeDone,
                              skipped && styles.badgeSkipped,
                            ]}
                          >
                            {done ? 'Done' : skipped ? 'Skipped' : 'Start'}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  )
                })}
              </View>
            )
          })}
        </View>
        )}
      </ScrollView>
    )
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>
        {plan.planLabel.toUpperCase()} · {plan.daysPerWeek} DAYS/WK
        {plan.weeksToRace ? ` · ${plan.weeksToRace}W TO RACE` : ''}
      </Text>
      <Text style={styles.title}>Today’s run</Text>

      <Pressable
        style={styles.stripCard}
        onPress={onOpenCalendar}
        accessibilityRole="button"
        accessibilityLabel="Open training calendar"
      >
        <View style={styles.stripHeader}>
          <Text style={styles.stripHeaderTitle}>THIS WEEK</Text>
          <Text style={styles.stripHeaderAction}>Calendar ›</Text>
        </View>
        <View style={styles.stripRow}>
          {weekStrip.map((day) => {
            const isCompleted = day.status === 'completed'
            const isScheduled = day.status === 'scheduled'
            return (
              <View key={day.isoDate} style={styles.stripItem}>
                <Text style={[styles.stripDayLabel, day.isToday && styles.stripTodayText]}>
                  {day.shortLabel}
                </Text>
                <View
                  style={[
                    styles.stripCircle,
                    isScheduled && styles.stripCircleScheduled,
                    isCompleted && styles.stripCircleDone,
                    day.isToday && styles.stripCircleToday,
                  ]}
                >
                  <Text
                    style={[
                      styles.stripDateNum,
                      isCompleted && styles.stripDateDoneText,
                    ]}
                  >
                    {isCompleted ? '✓' : day.dayNumber}
                  </Text>
                </View>
              </View>
            )
          })}
        </View>
      </Pressable>

      {plan.coachAdjustment ? (
        <View style={styles.coachBanner}>
          <Text style={styles.coachBannerText}>{plan.coachAdjustment}</Text>
        </View>
      ) : null}

      {nextWorkout ? (
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <Text style={styles.heroTag}>
              WEEK {nextWorkout.weekNumber} ·{' '}
              {nextWorkout.scheduledDate
                ? formatFriendlyDate(nextWorkout.scheduledDate).toUpperCase()
                : `WORKOUT ${nextWorkout.workoutNumber}`}
            </Text>
            <Text style={styles.heroDuration}>{nextWorkout.durationMinutes} min</Text>
          </View>
          <Text style={styles.heroWorkoutTitle}>{nextWorkout.title}</Text>
          <Text style={styles.heroSubtitle}>{nextWorkout.coachWhy}</Text>

          <View style={styles.timelineWrap}>
            <WorkoutStepTimeline steps={nextWorkout.steps} />
          </View>

          <View style={styles.stepPreview}>
            {nextWorkout.steps.slice(0, 4).map((step, i) => {
              const paceLabel = formatPaceRange(step.targetPaceRange, distanceUnit)
              return (
                <View key={step.id} style={styles.stepRow}>
                  <Text style={styles.stepIndex}>{i + 1}</Text>
                  <Text style={styles.stepLabel}>
                    {step.label} — {step.durationMinutes} min
                    {paceLabel ? ` (${paceLabel})` : ''}
                  </Text>
                </View>
              )
            })}
            {nextWorkout.steps.length > 4 && (
              <Text style={styles.moreSteps}>
                + {nextWorkout.steps.length - 4} more steps
              </Text>
            )}
          </View>

          <Pressable style={styles.cta} onPress={() => onStartWorkout(nextWorkout)}>
            <Text style={styles.ctaText}>Start workout</Text>
          </Pressable>

          <View style={styles.cardLinks}>
            <Pressable onPress={() => onOpenDetail(nextWorkout)}>
              <Text style={styles.rescheduleText}>Full breakdown</Text>
            </Pressable>
            <Text style={styles.linkDot}>·</Text>
            <Pressable onPress={() => onManageWorkout(nextWorkout)}>
              <Text style={styles.rescheduleText}>Move day or skip</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.heroCard}>
          <Text style={styles.heroWorkoutTitle}>{plan.planLabel} Completed</Text>
          <Text style={styles.heroSubtitle}>
            You finished every workout in your {plan.weeksTotal}-week plan. Pick a new goal in Profile whenever you’re ready.
          </Text>
        </View>
      )}

      <View style={styles.progressBox}>
        <View style={styles.weekHeader}>
          <Text style={styles.weekTitle}>
            Week {plan.currentWeek} of {plan.weeksTotal}
          </Text>
          <Text style={styles.weekMeta}>{completedCount} runs completed</Text>
        </View>
        <Text style={styles.coachNote}>
          {appleWatch
            ? 'Your plan on your phone. Your coach on your wrist.'
            : 'Phone audio and vibration cues guide every walk and run step.'}
        </Text>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  eyebrow: { ...typography.caption, color: colors.textMuted, letterSpacing: 1 },
  title: { ...typography.h1, color: colors.textPrimary, marginTop: spacing.xs, marginBottom: spacing.md },
  subtitle: { ...typography.body, color: colors.textMuted, marginBottom: spacing.md },
  stripCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  stripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
  },
  stripHeaderTitle: {
    ...typography.caption,
    fontSize: 11,
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
  stripHeaderAction: {
    ...typography.caption,
    fontSize: 12,
    fontWeight: '700',
    color: colors.success,
  },
  stripRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stripItem: { alignItems: 'center', gap: 4, flex: 1 },
  stripDayLabel: { ...typography.caption, fontSize: 11, color: colors.textMuted },
  stripTodayText: { color: colors.textPrimary, fontWeight: '700' },
  stripCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  stripCircleScheduled: {
    backgroundColor: '#F6FBE0',
    borderWidth: 1.5,
    borderColor: colors.accent,
  },
  stripCircleDone: {
    backgroundColor: colors.success,
  },
  stripCircleToday: {
    borderWidth: 1.5,
    borderColor: colors.textPrimary,
  },
  stripDateNum: { ...typography.caption, fontSize: 12, color: colors.textPrimary, fontWeight: '600' },
  stripDateDoneText: { color: '#FFFFFF', fontWeight: '700' },
  coachBanner: {
    backgroundColor: '#E5F3EC',
    borderRadius: radius.medium,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  coachBannerText: { ...typography.caption, color: colors.success, fontWeight: '600' },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.large,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroTag: { ...typography.caption, color: colors.textMuted },
  heroDuration: { ...typography.caption, fontWeight: '700', color: colors.success },
  heroWorkoutTitle: { ...typography.h2, color: colors.textPrimary, marginTop: spacing.xs },
  heroSubtitle: { ...typography.body, color: colors.textMuted, marginTop: spacing.xs },
  timelineWrap: { marginTop: spacing.md },
  stepPreview: { marginTop: spacing.md, gap: spacing.xs },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepIndex: {
    ...typography.caption,
    width: 22,
    height: 22,
    borderRadius: 11,
    textAlign: 'center',
    lineHeight: 22,
    backgroundColor: colors.background,
    color: colors.textPrimary,
  },
  stepLabel: { ...typography.caption, color: colors.textPrimary, flex: 1 },
  moreSteps: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  cta: {
    marginTop: spacing.lg,
    backgroundColor: colors.accent,
    borderRadius: radius.large,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  ctaText: { ...typography.body, fontWeight: '700', color: colors.textPrimary },
  cardLinks: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  linkDot: { ...typography.caption, color: colors.textMuted },
  rescheduleText: {
    ...typography.caption,
    color: colors.textMuted,
    textDecorationLine: 'underline',
  },
  progressBox: {
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  weekHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  weekTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  weekTitle: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
  currentWeekPill: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: colors.accent,
    color: colors.textPrimary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  weekMeta: { ...typography.caption, color: colors.textMuted },
  coachNote: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  viewTabs: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  viewTab: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radius.small,
  },
  viewTabActive: { backgroundColor: colors.accent },
  viewTabText: { ...typography.caption, color: colors.textMuted },
  viewTabTextActive: { color: colors.textPrimary, fontWeight: '700' },
  stack: { gap: spacing.md },
  weekCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  planRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  planInfo: { flex: 1 },
  planWorkoutTitle: { ...typography.body, fontWeight: '500', color: colors.textPrimary },
  skippedTitle: { color: colors.textMuted, textDecorationLine: 'line-through' },
  planWorkoutMeta: { ...typography.caption, color: colors.textMuted },
  rowActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  moveBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.small,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  moveText: { ...typography.caption, color: colors.textMuted },
  badge: {
    ...typography.caption,
    backgroundColor: colors.accent,
    color: colors.textPrimary,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.small,
    overflow: 'hidden',
  },
  badgeDone: {
    backgroundColor: '#E5F3EC',
    color: colors.success,
  },
  badgeSkipped: {
    backgroundColor: colors.background,
    color: colors.textMuted,
  },
})
