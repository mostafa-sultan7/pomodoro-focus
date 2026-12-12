import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { Stepper } from '@/components/Stepper';
import { useTimer } from '@/components/TimerProvider';
import { AppText, Button, Card, Chip, ChipRow, Divider, LoadingView, Screen, SectionHeader, SwitchRow } from '@/components/ui';
import { DEFAULT_SETTINGS, LIMITS } from '@/features/timer';

const PRESETS = [
  { label: 'Classic 25/5', focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15 },
  { label: 'Deep 50/10', focusMinutes: 50, shortBreakMinutes: 10, longBreakMinutes: 30 },
  { label: 'Short 15/3', focusMinutes: 15, shortBreakMinutes: 3, longBreakMinutes: 10 },
] as const;

export default function SessionSettings() {
  const { ready, settings, state, updateSettings } = useTimer();
  if (!ready) return <LoadingView />;
  const busy = state.status !== 'idle';
  return (
    <Screen>
      <SectionHeader title="Presets" />
      <ChipRow>
        {PRESETS.map((p) => (
          <Chip
            key={p.label}
            label={p.label}
            selected={settings.focusMinutes === p.focusMinutes && settings.shortBreakMinutes === p.shortBreakMinutes && settings.longBreakMinutes === p.longBreakMinutes}
            onPress={() => updateSettings({ focusMinutes: p.focusMinutes, shortBreakMinutes: p.shortBreakMinutes, longBreakMinutes: p.longBreakMinutes })}
          />
        ))}
      </ChipRow>

      <SectionHeader title="Durations" />
      <Card>
        <Stepper label="Focus" unit="min" value={settings.focusMinutes} {...LIMITS.focusMinutes} step={settings.focusMinutes >= 30 ? 5 : 1} onChange={(v) => updateSettings({ focusMinutes: v })} />
        <Divider />
        <Stepper label="Short break" unit="min" value={settings.shortBreakMinutes} {...LIMITS.shortBreakMinutes} onChange={(v) => updateSettings({ shortBreakMinutes: v })} />
        <Divider />
        <Stepper label="Long break" unit="min" value={settings.longBreakMinutes} {...LIMITS.longBreakMinutes} step={settings.longBreakMinutes >= 20 ? 5 : 1} onChange={(v) => updateSettings({ longBreakMinutes: v })} />
        {busy ? (
          <AppText variant="caption" tone="muted" style={{ marginTop: 8 }}>
            The session in progress keeps its length; changes apply from the next one.
          </AppText>
        ) : null}
      </Card>

      <SectionHeader title="Cycle" />
      <Card>
        <Stepper
          label="Sessions before a long break"
          value={settings.sessionsBeforeLongBreak}
          {...LIMITS.sessionsBeforeLongBreak}
          onChange={(v) => updateSettings({ sessionsBeforeLongBreak: v })}
        />
        <Divider />
        <View style={{ gap: 4, paddingVertical: 8 }}>
          <SwitchRow label="Start breaks automatically" description="When a focus session ends, the break begins right away." value={settings.autoStartBreaks} onValueChange={(v) => updateSettings({ autoStartBreaks: v })} />
          <SwitchRow label="Start focus automatically" description="When a break ends, the next focus session begins right away." value={settings.autoStartFocus} onValueChange={(v) => updateSettings({ autoStartFocus: v })} />
        </View>
      </Card>

      <Button
        title="Restore defaults"
        variant="ghost"
        icon="refresh"
        onPress={() =>
          updateSettings({
            focusMinutes: DEFAULT_SETTINGS.focusMinutes,
            shortBreakMinutes: DEFAULT_SETTINGS.shortBreakMinutes,
            longBreakMinutes: DEFAULT_SETTINGS.longBreakMinutes,
            sessionsBeforeLongBreak: DEFAULT_SETTINGS.sessionsBeforeLongBreak,
            autoStartBreaks: DEFAULT_SETTINGS.autoStartBreaks,
            autoStartFocus: DEFAULT_SETTINGS.autoStartFocus,
          })
        }
      />
      <Button title="Done" onPress={() => router.back()} />
    </Screen>
  );
}
