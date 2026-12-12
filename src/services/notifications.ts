import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * Local notifications only. Nothing here talks to a push service.
 * Every call is wrapped so that a missing permission or an unsupported
 * platform (e.g. web) never crashes the app.
 */

let configured = false;

export function configureNotifications(): void {
  if (configured || Platform.OS === 'web') return;
  configured = true;
  Notifications.setNotificationHandler({
    // While the app is open the timer plays its own sound, so phase-end
    // notifications show a banner silently instead of playing a second sound.
    handleNotification: async (n) => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: n.request.content.data?.kind !== 'phase-end',
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    void Notifications.setNotificationChannelAsync('default', {
      name: 'Timer alerts',
      importance: Notifications.AndroidImportance.HIGH,
    }).catch(() => undefined);
    void Notifications.setNotificationChannelAsync('silent', {
      name: 'Timer alerts (silent)',
      importance: Notifications.AndroidImportance.HIGH,
      sound: null,
      enableVibrate: false,
    }).catch(() => undefined);
  }
}

export type PermissionResult = 'granted' | 'denied' | 'unavailable';

/** Asks for permission only when needed (call this right before scheduling). */
export async function ensureNotificationPermission(): Promise<PermissionResult> {
  if (Platform.OS === 'web') return 'unavailable';
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return 'granted';
    if (!current.canAskAgain) return 'denied';
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted ? 'granted' : 'denied';
  } catch {
    return 'unavailable';
  }
}

export async function scheduleAt(date: Date, title: string, body: string, data: Record<string, unknown> = {}, sound = true): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  if (date.getTime() <= Date.now() + 1000) return null;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title, body, data, sound },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: sound ? 'default' : 'silent' },
    });
  } catch {
    return null;
  }
}

export async function cancelNotification(id: string | null | undefined): Promise<void> {
  if (!id || Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // Already fired or removed.
  }
}

export async function cancelAllNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // ignore
  }
}
