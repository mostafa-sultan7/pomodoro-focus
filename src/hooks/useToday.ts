import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { todayKey } from '@/lib/date';

/**
 * The current local day, kept fresh across midnight and when the app returns
 * to the foreground (e.g. after travelling to another time zone).
 */
export function useToday(): string {
  const [today, setToday] = useState(todayKey());
  useEffect(() => {
    const check = () => setToday((t) => (t === todayKey() ? t : todayKey()));
    const now = new Date();
    const msToMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1).getTime() - now.getTime();
    const timer = setTimeout(check, msToMidnight);
    const interval = setInterval(check, 60_000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      sub.remove();
    };
  }, [today]);
  return today;
}
