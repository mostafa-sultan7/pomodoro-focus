import { Ionicons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { Text, View, useWindowDimensions } from 'react-native';

import { useTimer } from '@/components/TimerProvider';
import { AppText, Button, Card, Chip, ChipRow, IconButton, LoadingView, Ring, Row, Screen, SegmentedControl, TextField } from '@/components/ui';
import { listSessions, recentTaskTitles } from '@/db/repositories';
import { formatFocusTime, totals } from '@/features/stats';
import { PHASE_LABEL, canFinishEarly, elapsedMs, formatClock, progress, remainingMs, type Phase } from '@/features/timer';
import { useFocusData } from '@/hooks/useAsync';
import { useToday } from '@/hooks/useToday';
import { confirmDestructive } from '@/lib/confirm';
import { fromDateKey } from '@/lib/date';
import { useTheme } from '@/theme/ThemeProvider';

export default function TimerScreen() {
  const db = useSQLiteContext();
  const today = useToday();
  const { colors, spacing } = useTheme();
  const { width } = useWindowDimensions();
  const timer = useTimer();
  const { state, settings, now } = timer;

  const { data } = useFocusData(async () => {
    const [sessions, titles] = await Promise.all([listSessions(db, fromDateKey(today).toISOString()), recentTaskTitles(db)]);
    return { today: totals(sessions), titles };
  }, [db, today, timer.sessionsVersion]);

  if (!timer.ready) return <LoadingView />;

  const isFocus = state.phase === 'focus';
  const accent = isFocus ? colors.primary : colors.success;
  const remaining = remainingMs(state, now);
  const ringSize = Math.min(width - 64, 300);
  const idle = state.status === 'idle';
  const running = state.status === 'running';
  const statusText = running ? (isFocus ? 'Focusing' : 'On a break') : state.status === 'paused' ? 'Paused' : 'Ready';

  const cancel = async () => {
    const spentMin = Math.floor(elapsedMs(state, Date.now()) / 60000);
    if (isFocus && spentMin >= 1) {
      const ok = await confirmDestructive('Cancel this session?', `You’ve focused for ${spentMin} min. It will be saved in your history as cancelled.`, 'Cancel session');
      if (!ok) return;
    }
    await timer.reset();
  };

  return (
    <Screen>
      <Stack.Screen options={{ headerRight: () => <IconButton icon="options-outline" accessibilityLabel="Session settings" onPress={() => router.push('/session-settings')} /> }} />

      {idle ? (
        <SegmentedControl<Phase>
          value={state.phase}
          onChange={(p) => timer.selectPhase(p)}
          options={[
            { value: 'focus', label: 'Focus' },
            { value: 'short', label: 'Short break' },
            { value: 'long', label: 'Long break' },
          ]}
        />
      ) : (
        <AppText variant="label" align="center" color={accent}>
          {PHASE_LABEL[state.phase].toUpperCase()}
        </AppText>
      )}

      <View style={{ alignItems: 'center', paddingVertical: spacing.md }}>
        <Ring progress={progress(state, now)} size={ringSize} thickness={14} color={accent}>
          <View
            style={{ alignItems: 'center' }}
            accessible
            accessibilityRole="timer"
            accessibilityLabel={`${PHASE_LABEL[state.phase]}, ${statusText}, ${Math.ceil(remaining / 60000)} minutes remaining`}
          >
            <Text style={{ fontSize: ringSize > 260 ? 64 : 52, fontWeight: '300', color: colors.text, fontVariant: ['tabular-nums'], letterSpacing: -1 }}>{formatClock(remaining)}</Text>
            <AppText tone="muted">{statusText}</AppText>
          </View>
        </Ring>
        <Row gap={8} style={{ marginTop: spacing.lg }}>
          {Array.from({ length: settings.sessionsBeforeLongBreak }, (_, i) => (
            <View
              key={i}
              style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: i < state.focusCount ? colors.primary : colors.surfaceAlt, borderWidth: 1, borderColor: i < state.focusCount ? colors.primary : colors.border }}
            />
          ))}
        </Row>
        <AppText variant="caption" tone="muted" style={{ marginTop: spacing.xs }}>
          {Math.min(state.focusCount, settings.sessionsBeforeLongBreak)} of {settings.sessionsBeforeLongBreak} sessions before a long break
        </AppText>
      </View>

      {isFocus ? (
        <TextField
          placeholder="What are you working on? (optional)"
          value={state.taskTitle}
          onChangeText={timer.setTaskTitle}
          maxLength={80}
          returnKeyType="done"
          accessibilityLabel="Task title"
        />
      ) : null}
      {isFocus && idle && !state.taskTitle && data?.titles.length ? (
        <ChipRow>
          {data.titles.map((t) => (
            <Chip key={t} label={t} icon="time-outline" onPress={() => timer.setTaskTitle(t)} />
          ))}
        </ChipRow>
      ) : null}

      {idle ? (
        <Button title={isFocus ? 'Start focus' : 'Start break'} icon="play" size="lg" onPress={timer.start} />
      ) : (
        <View style={{ gap: spacing.sm }}>
          <Button title={running ? 'Pause' : 'Resume'} icon={running ? 'pause' : 'play'} size="lg" onPress={running ? timer.pause : timer.start} />
          <Row gap={spacing.sm}>
            <View style={{ flex: 1 }}>
              <Button title={isFocus ? 'Cancel' : 'Reset'} variant="secondary" icon="close" onPress={cancel} fullWidth />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title={isFocus ? 'Complete' : 'Skip break'}
                variant="secondary"
                icon={isFocus ? 'checkmark' : 'play-skip-forward'}
                disabled={!canFinishEarly(state, now)}
                onPress={timer.finishEarly}
                fullWidth
                accessibilityHint={isFocus ? 'Saves the time focused so far as a completed session' : undefined}
              />
            </View>
          </Row>
          {isFocus && !canFinishEarly(state, now) ? (
            <AppText variant="caption" tone="subtle" align="center">
              You can complete a session early after the first minute.
            </AppText>
          ) : null}
        </View>
      )}

      {timer.notificationsDenied ? (
        <Row gap={spacing.xs}>
          <Ionicons name="notifications-off-outline" size={16} color={colors.warning} />
          <AppText variant="caption" tone="warning" style={{ flex: 1 }}>
            Notifications are blocked, so you won’t be alerted in the background. Allow them in your device settings.
          </AppText>
        </Row>
      ) : null}

      <Card onPress={() => router.navigate('/stats')} accessibilityLabel="Today's focus. Open statistics">
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <AppText variant="label" tone="muted">
              TODAY
            </AppText>
            <AppText variant="heading">{formatFocusTime(data?.today.focusSeconds ?? 0)} focused</AppText>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <AppText variant="title" tone="primary">
              {data?.today.completed ?? 0}
            </AppText>
            <AppText variant="caption" tone="muted">
              {data?.today.completed === 1 ? 'session' : 'sessions'}
            </AppText>
          </View>
        </Row>
      </Card>
      <AppText variant="caption" tone="subtle" align="center">
        {settings.focusMinutes} min focus · {settings.shortBreakMinutes} min short break · {settings.longBreakMinutes} min long break
      </AppText>
    </Screen>
  );
}
