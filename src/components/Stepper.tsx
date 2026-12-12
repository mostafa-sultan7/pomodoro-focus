import React from 'react';
import { View } from 'react-native';

import { AppText, IconButton } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}

/** A labelled −/+ number control with large touch targets. */
export function Stepper({ label, value, min, max, step = 1, unit, onChange }: StepperProps) {
  const { colors, spacing, radius } = useTheme();
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56 }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value, text: `${value}${unit ? ` ${unit}` : ''}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === 'increment' ? step : -step))}
    >
      <AppText variant="subheading" style={{ flex: 1 }}>
        {label}
      </AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.surfaceAlt, borderRadius: radius.pill, padding: 2 }}>
        <IconButton icon="remove" accessibilityLabel={`Decrease ${label}`} onPress={() => set(value - step)} disabled={value <= min} />
        <AppText variant="subheading" align="center" style={{ minWidth: 64, fontVariant: ['tabular-nums'] }}>
          {value}
          {unit ? ` ${unit}` : ''}
        </AppText>
        <IconButton icon="add" accessibilityLabel={`Increase ${label}`} onPress={() => set(value + step)} disabled={value >= max} />
      </View>
    </View>
  );
}
