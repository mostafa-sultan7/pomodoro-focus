import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { Platform, View } from 'react-native';

import { Stepper } from '@/components/Stepper';
import { useTimer } from '@/components/TimerProvider';
import { AppText, Button, Card, Chip, ChipRow, Divider, ListRow, LoadingView, Screen, SectionHeader, SegmentedControl, SwitchRow, ThemeModePicker } from '@/components/ui';
import { AboutSection } from '@/components/AboutSection';
import { APP_CONFIG } from '@/constants/app';
import { deleteAllSessions } from '@/db/repositories';
import { useWeekStart } from '@/hooks/useSettings';
import { confirmDestructive, notify } from '@/lib/confirm';
import { ensureNotificationPermission } from '@/services/notifications';
import { BACKGROUND_SOUND_OPTIONS, TIMER_SOUND_OPTIONS, playTimerSound } from '@/services/sounds';

export default function Settings() {
  const db = useSQLiteContext();
  const { ready, settings, updateSettings, reset, state } = useTimer();
  const [weekStart, setWeekStart] = useWeekStart();
  if (!ready) return <LoadingView />;

  return (
    <Screen>
      <SectionHeader title="Timer" />
      <Card padded={false}>
        <View style={{ paddingHorizontal: 16 }}>
          <ListRow
            title="Session settings"
            subtitle={`${settings.focusMinutes}/${settings.shortBreakMinutes}/${settings.longBreakMinutes} min · long break every ${settings.sessionsBeforeLongBreak}`}
            icon="timer-outline"
            chevron
            onPress={() => router.push('/session-settings')}
          />
        </View>
      </Card>

      <SectionHeader title="Notifications" />
      <Card>
        <View style={{ gap: 4 }}>
          <SwitchRow
            label="Notify when a session ends"
            description={Platform.OS === 'web' ? 'Notifications are available in the iOS and Android app.' : 'Local notifications for the end of focus sessions and breaks.'}
            value={settings.notificationsEnabled}
            disabled={Platform.OS === 'web'}
            onValueChange={async (v) => {
              if (v && (await ensureNotificationPermission()) === 'denied') {
                notify('Notifications are off', 'Allow notifications for this app in your device settings.');
                return;
              }
              await updateSettings({ notificationsEnabled: v });
            }}
          />
          <SwitchRow
            label="Notification sound"
            description="Play a sound with notifications when the app is in the background."
            value={settings.notificationSound}
            disabled={!settings.notificationsEnabled || Platform.OS === 'web'}
            onValueChange={(v) => updateSettings({ notificationSound: v })}
          />
        </View>
      </Card>

      <SectionHeader title="Sounds" />
      <Card>
        <View style={{ gap: 12 }}>
          <AppText variant="label" tone="muted">
            Timer sound (when the app is open)
          </AppText>
          <ChipRow>
            {TIMER_SOUND_OPTIONS.map((o) => (
              <Chip
                key={o.value}
                label={o.label}
                selected={settings.timerSound === o.value}
                onPress={async () => {
                  await updateSettings({ timerSound: o.value });
                  void playTimerSound(o.value);
                }}
              />
            ))}
          </ChipRow>
          <Divider />
          <AppText variant="label" tone="muted">
            Background sound during focus
          </AppText>
          <ChipRow>
            {BACKGROUND_SOUND_OPTIONS.map((o) => (
              <Chip key={o.value} label={o.label} selected={settings.backgroundSound === o.value} onPress={() => updateSettings({ backgroundSound: o.value })} />
            ))}
          </ChipRow>
          {settings.backgroundSound !== 'none' ? (
            <Stepper
              label="Volume"
              unit="%"
              value={Math.round(settings.backgroundVolume * 100)}
              min={10}
              max={100}
              step={10}
              onChange={(v) => updateSettings({ backgroundVolume: v / 100 })}
            />
          ) : null}
          <AppText variant="caption" tone="muted">
            Background sounds play during running focus sessions while the app is open, and mix with your own music. All sounds are original, generated for this app.
          </AppText>
        </View>
      </Card>

      <SectionHeader title="Appearance" />
      <Card>
        <View style={{ gap: 16 }}>
          <ThemeModePicker />
          <SegmentedControl
            label="Week starts on"
            value={String(weekStart)}
            onChange={(v) => setWeekStart(Number(v))}
            options={[
              { value: '1', label: 'Monday' },
              { value: '0', label: 'Sunday' },
              { value: '6', label: 'Saturday' },
            ]}
          />
        </View>
      </Card>

      <SectionHeader title="Data" />
      <Card>
        <Button
          title="Delete focus history"
          variant="danger"
          icon="trash-outline"
          onPress={async () => {
            if (await confirmDestructive('Delete all history?', 'Every focus session and all statistics are removed from this device. Your settings are kept.', 'Delete history')) {
              if (state.status !== 'idle') await reset();
              await deleteAllSessions(db);
              notify('History deleted');
            }
          }}
        />
      </Card>
      <AppText variant="caption" tone="subtle" align="center">
        {APP_CONFIG.name} works fully offline. Sessions and settings are stored only on this device.
      </AppText>
      <AboutSection />
    </Screen>
  );
}
