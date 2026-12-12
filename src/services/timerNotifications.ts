import { notificationText, upcomingEnds, type TimerSettings, type TimerState } from '@/features/timer';
import { readJSON, writeJSON } from '@/lib/storage';
import { cancelNotification, scheduleAt } from '@/services/notifications';

const KEY = 'timerNotificationIds';

/**
 * Replaces scheduled phase-end notifications with ones matching the current
 * timer. While phases auto-start, the following phase ends are queued too, so
 * alerts keep arriving even if the app stays in the background.
 */
export async function syncTimerNotifications(state: TimerState, settings: TimerSettings): Promise<void> {
  const old = await readJSON<string[]>(KEY, []);
  for (const id of old) await cancelNotification(id);
  const ids: string[] = [];
  if (settings.notificationsEnabled) {
    for (const end of upcomingEnds(state, settings)) {
      const { title, body } = notificationText(end, settings);
      const id = await scheduleAt(new Date(end.endedAt), title, body, { kind: 'phase-end', phase: end.phase }, settings.notificationSound);
      if (id) ids.push(id);
    }
  }
  await writeJSON(KEY, ids);
}
