import React, { useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import {
  getMonthCalendarCells,
  getPlanMonths,
  type MonthCalendarCell,
} from '../../../api/src/planGenerator.ts'
import type { TrainingPlan, Workout } from '../../../api/src/types.ts'
import { colors, radius, spacing, typography } from '../theme/tokens'

const WEEKDAY_HEADERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

interface Props {
  plan: TrainingPlan
  completedIds: Set<string>
  onSelectWorkout: (workout: Workout) => void
}

function chunkIntoWeeks(cells: MonthCalendarCell[]): MonthCalendarCell[][] {
  const padded = [...cells]
  while (padded.length % 7 !== 0) {
    padded.push({
      key: `tail-${padded.length}`,
      isToday: false,
      isTargetRaceDate: false,
      status: 'empty',
    })
  }
  const rows: MonthCalendarCell[][] = []
  for (let i = 0; i < padded.length; i += 7) {
    rows.push(padded.slice(i, i + 7))
  }
  return rows
}

export function PlanCalendar({ plan, completedIds, onSelectWorkout }: Props) {
  const months = useMemo(() => getPlanMonths(plan), [plan])
  const [monthIdx, setMonthIdx] = useState(0)

  const activeMonth = months[Math.min(monthIdx, Math.max(0, months.length - 1))]
  const cells = useMemo(() => {
    if (!activeMonth) return []
    return getMonthCalendarCells(
      plan,
      completedIds,
      activeMonth.year,
      activeMonth.monthZeroIndexed
    )
  }, [plan, completedIds, activeMonth])

  const rows = useMemo(() => chunkIntoWeeks(cells), [cells])

  if (!activeMonth) return null

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Pressable
          style={[styles.navBtn, monthIdx === 0 && styles.navBtnDisabled]}
          onPress={() => setMonthIdx((i) => Math.max(0, i - 1))}
          disabled={monthIdx === 0}
        >
          <Text style={styles.navText}>‹</Text>
        </Pressable>
        <Text style={styles.monthLabel}>{activeMonth.label}</Text>
        <Pressable
          style={[styles.navBtn, monthIdx >= months.length - 1 && styles.navBtnDisabled]}
          onPress={() => setMonthIdx((i) => Math.min(months.length - 1, i + 1))}
          disabled={monthIdx >= months.length - 1}
        >
          <Text style={styles.navText}>›</Text>
        </Pressable>
      </View>

      <View style={styles.weekHeader}>
        {WEEKDAY_HEADERS.map((label, idx) => (
          <Text key={`${label}-${idx}`} style={styles.weekdayText}>
            {label}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {rows.map((row, rIdx) => (
          <View key={`row-${rIdx}`} style={styles.row}>
            {row.map((cell) => {
              if (cell.status === 'empty') {
                return <View key={cell.key} style={styles.cell} />
              }

              const isCompleted = cell.status === 'completed'
              const isEasy = cell.status === 'scheduled'
              const isQuality = cell.status === 'quality'
              const isRace = cell.status === 'race'
              const isSkipped = cell.status === 'skipped'

              return (
                <Pressable
                  key={cell.key}
                  style={styles.cell}
                  onPress={() => cell.workout && onSelectWorkout(cell.workout)}
                  disabled={!cell.workout}
                >
                  <View
                    style={[
                      styles.dayCircle,
                      isEasy && styles.dayEasy,
                      isQuality && styles.dayQuality,
                      isRace && styles.dayRace,
                      isCompleted && styles.dayDone,
                      isSkipped && styles.daySkipped,
                      cell.isToday && styles.dayToday,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayNum,
                        (isCompleted || isRace) && styles.dayNumLight,
                        isSkipped && styles.dayNumSkipped,
                      ]}
                    >
                      {isCompleted ? '✓' : cell.dayOfMonth}
                    </Text>
                  </View>
                  {cell.isTargetRaceDate || isRace ? (
                    <Text style={styles.raceTag}>RACE</Text>
                  ) : null}
                </Pressable>
              )
            })}
          </View>
        ))}
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.success }]} />
          <Text style={styles.legendText}>Done</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.accent }]} />
          <Text style={styles.legendText}>Easy / Long</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: '#E5F3EC', borderWidth: 1, borderColor: colors.success }]} />
          <Text style={styles.legendText}>Quality</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.textPrimary }]} />
          <Text style={styles.legendText}>Race</Text>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.large,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  navBtnDisabled: { opacity: 0.35 },
  navText: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  monthLabel: { ...typography.body, fontWeight: '700', color: colors.textPrimary },
  weekHeader: {
    flexDirection: 'row',
    paddingTop: spacing.xs,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    ...typography.caption,
    fontSize: 11,
    color: colors.textMuted,
  },
  grid: { gap: spacing.xs },
  row: { flexDirection: 'row' },
  cell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 3,
    minHeight: 42,
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayEasy: {
    backgroundColor: colors.accent,
  },
  dayQuality: {
    backgroundColor: '#E5F3EC',
    borderWidth: 1.5,
    borderColor: colors.success,
  },
  dayRace: {
    backgroundColor: colors.textPrimary,
  },
  dayDone: {
    backgroundColor: colors.success,
  },
  daySkipped: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayToday: {
    borderWidth: 2,
    borderColor: colors.textPrimary,
  },
  dayNum: {
    ...typography.caption,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  dayNumLight: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  dayNumSkipped: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  raceTag: {
    fontSize: 8,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 1,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  legendText: { ...typography.caption, fontSize: 11, color: colors.textMuted },
})
