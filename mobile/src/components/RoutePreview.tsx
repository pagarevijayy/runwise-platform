import React from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Circle, Line, Polyline } from 'react-native-svg'
import { normalizeRouteToSvgPoints } from '../../../api/src/gpsMetrics.ts'
import type { RoutePoint } from '../../../api/src/types.ts'
import { colors, radius } from '../theme/tokens'

interface Props {
  points: RoutePoint[]
  width?: number
  height?: number
}

export function RoutePreview({ points, width = 280, height = 140 }: Props) {
  const projected = normalizeRouteToSvgPoints(points, width, height, 14)
  if (!projected.pointsAttr) return null

  return (
    <View style={[styles.frame, { width, height }]}>
      <Svg width={width} height={height}>
        <Line
          x1={0}
          y1={height * 0.33}
          x2={width}
          y2={height * 0.33}
          stroke={colors.border}
          strokeWidth={1}
        />
        <Line
          x1={0}
          y1={height * 0.66}
          x2={width}
          y2={height * 0.66}
          stroke={colors.border}
          strokeWidth={1}
        />
        <Polyline
          points={projected.pointsAttr}
          fill="none"
          stroke={colors.success}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {projected.start && (
          <Circle
            cx={projected.start.x}
            cy={projected.start.y}
            r={5}
            fill={colors.accent}
            stroke={colors.textPrimary}
            strokeWidth={2}
          />
        )}
        {projected.end && (
          <Circle
            cx={projected.end.x}
            cy={projected.end.y}
            r={4.5}
            fill={colors.textPrimary}
          />
        )}
      </Svg>
    </View>
  )
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: colors.background,
    borderRadius: radius.medium,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    alignSelf: 'center',
  },
})
