import React, { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

import { AppText } from './primitives';

export interface BarDatum {
  label: string;
  value: number;
  color?: string;
  /** Optional secondary value drawn as a lighter bar behind (e.g. planned vs actual). */
  compare?: number;
}

interface BarChartProps {
  data: readonly BarDatum[];
  height?: number;
  formatValue?: (v: number) => string;
  accessibilityLabel: string;
  showValues?: boolean;
}

export function BarChart({ data, height = 180, formatValue = (v) => String(v), accessibilityLabel, showValues }: BarChartProps) {
  const { colors, typography } = useTheme();
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const max = Math.max(1, ...data.map((d) => Math.max(d.value, d.compare ?? 0)));
  const labelH = 20;
  const valueH = showValues ? 16 : 4;
  const chartH = height - labelH - valueH;
  const slot = data.length ? width / data.length : 0;
  const barW = Math.max(4, Math.min(36, slot * 0.6));
  return (
    <View onLayout={onLayout} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel} style={{ height }}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          {[0.25, 0.5, 0.75, 1].map((g) => (
            <Line
              key={g}
              x1={0}
              x2={width}
              y1={valueH + chartH * (1 - g)}
              y2={valueH + chartH * (1 - g)}
              stroke={colors.border}
              strokeDasharray="3 4"
              strokeWidth={1}
            />
          ))}
          {data.map((d, i) => {
            const x = i * slot + (slot - barW) / 2;
            const h = Math.max(d.value > 0 ? 3 : 0, (d.value / max) * chartH);
            const ch = d.compare !== undefined ? (d.compare / max) * chartH : 0;
            return (
              <G key={`${d.label}-${i}`}>
                {d.compare !== undefined ? (
                  <Rect x={x - 3} y={valueH + chartH - ch} width={barW + 6} height={ch} rx={5} fill={colors.surfaceAlt} />
                ) : null}
                <Rect x={x} y={valueH + chartH - h} width={barW} height={h} rx={Math.min(6, barW / 2)} fill={d.color ?? colors.primary} />
                {showValues && d.value > 0 ? (
                  <SvgText x={x + barW / 2} y={valueH + chartH - h - 4} fontSize={10} fill={colors.textMuted} textAnchor="middle">
                    {formatValue(d.value)}
                  </SvgText>
                ) : null}
                <SvgText
                  x={x + barW / 2}
                  y={height - 5}
                  fontSize={typography.caption.fontSize - 1}
                  fill={colors.textMuted}
                  textAnchor="middle"
                >
                  {d.label}
                </SvgText>
              </G>
            );
          })}
        </Svg>
      ) : null}
    </View>
  );
}

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

function arcPath(cx: number, cy: number, r: number, start: number, end: number): string {
  const sweep = end - start;
  if (sweep >= Math.PI * 2 - 1e-6) {
    // full circle: draw two half arcs
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r}`;
  }
  const x1 = cx + r * Math.sin(start);
  const y1 = cy - r * Math.cos(start);
  const x2 = cx + r * Math.sin(end);
  const y2 = cy - r * Math.cos(end);
  const large = sweep > Math.PI ? 1 : 0;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
}

export function DonutChart({
  slices,
  size = 160,
  thickness = 22,
  centerLabel,
  centerValue,
  accessibilityLabel,
}: {
  slices: readonly DonutSlice[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
  accessibilityLabel: string;
}) {
  const { colors } = useTheme();
  const total = slices.reduce((a, s) => a + Math.max(0, s.value), 0);
  const r = (size - thickness) / 2;
  const c = size / 2;
  let angle = 0;
  const gap = slices.filter((s) => s.value > 0).length > 1 ? 0.03 : 0;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel} style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={c} cy={c} r={r} stroke={colors.surfaceAlt} strokeWidth={thickness} fill="none" />
        {total > 0
          ? slices.map((s) => {
              if (s.value <= 0) return null;
              const sweep = (s.value / total) * Math.PI * 2;
              const start = angle + gap / 2;
              const end = angle + sweep - gap / 2;
              angle += sweep;
              return <Path key={s.label} d={arcPath(c, c, r, start, Math.max(start + 0.001, end))} stroke={s.color} strokeWidth={thickness} strokeLinecap="butt" fill="none" />;
            })
          : null}
      </Svg>
      {centerLabel || centerValue ? (
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', padding: thickness }}>
          {centerValue ? (
            <AppText variant="subheading" numberOfLines={1} adjustsFontSizeToFit>
              {centerValue}
            </AppText>
          ) : null}
          {centerLabel ? (
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {centerLabel}
            </AppText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export function Legend({ items }: { items: readonly { label: string; color: string; value?: string }[] }) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm, flex: 1 }}>
      {items.map((i) => (
        <View key={i.label} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: i.color }} />
          <AppText variant="caption" style={{ flex: 1 }} numberOfLines={1}>
            {i.label}
          </AppText>
          {i.value ? (
            <AppText variant="caption" tone="muted">
              {i.value}
            </AppText>
          ) : null}
        </View>
      ))}
    </View>
  );
}

/** Small circular progress ring. */
export function Ring({ progress, size = 56, thickness = 6, color, children }: { progress: number; size?: number; thickness?: number; color?: string; children?: React.ReactNode }) {
  const { colors } = useTheme();
  const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const r = (size - thickness) / 2;
  const c = size / 2;
  return (
    <View style={{ width: size, height: size }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(p * 100) }}>
      <Svg width={size} height={size}>
        <Circle cx={c} cy={c} r={r} stroke={colors.surfaceAlt} strokeWidth={thickness} fill="none" />
        {p > 0 ? <Path d={arcPath(c, c, r, 0, Math.max(0.001, p * Math.PI * 2 - (p >= 1 ? 0 : 0.0001)))} stroke={color ?? colors.primary} strokeWidth={thickness} strokeLinecap="round" fill="none" /> : null}
      </Svg>
      {children ? <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>{children}</View> : null}
    </View>
  );
}
