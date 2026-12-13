import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import type { WorkoutStep } from '../../../api/src/types.ts'
import { colors, radius, spacing, typography } from '../theme/tokens'

function getStepColor(step: WorkoutStep): string {
  if (step.type === 'walk' || step.type === 'recover' || step.zone === 'walk') {
    return '#DCD6CA'
  }
  if (step.zone === 'tempo' || step.zone === 'interval' || step.zone === 'steady') {
    return colors.success
  }
  return colors.accent
}

interface Props {
  steps: WorkoutStep[]
  showLegend?: boolean
}

export function WorkoutStepTimeline({ steps, showLegend = false }: Props) {
  if (steps.length === 0) return null

  return (
    <View style={styles.wrap}>
      <View style={styles.bar}>
        {steps.map((step) => (
          <View
            key={step.id}
            style={[
              styles.segment,
              {
                flex: Math.max(1, step.durationMinutes),
                backgroundColor: getStepColor(step),
              },
            ]}
          />
        ))}
      </View>

      {showLegend ? (
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: '#DCD6CA' }]} />
            <Text style={styles.legendText}>Walk / Recover</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: colors.accent }]} />
            <Text style={styles.legendText}>Easy / Long</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: colors.success }]} />
            <Text style={styles.legendText}>Steady / Fast</Text>
          </View>
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  bar: {
    flexDirection: 'row',
    height: 10,
    borderRadius: radius.small,
    overflow: 'hidden',
    gap: 2,
  },
  segment: {
    height: '100%',
    borderRadius: 3,
  },
  legend: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: 2,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { ...typography.caption, fontSize: 11, color: colors.textMuted },
})
