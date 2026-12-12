import { addDays, compareKeys, rangeKeys, toDateKey, weekday, type DateKey } from '@/lib/date';
import type { FocusSession } from '@/types';

/** Local calendar day a session belongs to (the day it ended). */
export function sessionDay(s: Pick<FocusSession, 'completedAt'>): DateKey {
  return toDateKey(new Date(s.completedAt));
}

export interface Totals {
  focusSeconds: number;
  completed: number;
  cancelled: number;
  /** Share of started sessions that were completed, 0…1, or null with no sessions. */
  completionRate: number | null;
  averageSeconds: number;
}

export function totals(sessions: readonly FocusSession[]): Totals {
  const completed = sessions.filter((s) => s.status === 'completed');
  const focusSeconds = sessions.reduce((sum, s) => sum + s.durationSeconds, 0);
  return {
    focusSeconds,
    completed: completed.length,
    cancelled: sessions.length - completed.length,
    completionRate: sessions.length ? completed.length / sessions.length : null,
    averageSeconds: completed.length ? Math.round(completed.reduce((sum, s) => sum + s.durationSeconds, 0) / completed.length) : 0,
  };
}

export interface DaySummary {
  date: DateKey;
  seconds: number;
  completed: number;
}

/** One entry per day from `from` to `to` inclusive, including empty days. */
export function dailySummary(sessions: readonly FocusSession[], from: DateKey, to: DateKey): DaySummary[] {
  const map = new Map<DateKey, DaySummary>(rangeKeys(from, to).map((d) => [d, { date: d, seconds: 0, completed: 0 }]));
  for (const s of sessions) {
    const d = map.get(sessionDay(s));
    if (!d) continue;
    d.seconds += s.durationSeconds;
    if (s.status === 'completed') d.completed += 1;
  }
  return [...map.values()];
}

export function sessionsOn(sessions: readonly FocusSession[], day: DateKey): FocusSession[] {
  return sessions.filter((s) => sessionDay(s) === day);
}

/** Focus time per weekday (0 = Sunday), most productive first; days with no focus are omitted. */
export function weekdayTotals(sessions: readonly FocusSession[]): { weekday: number; seconds: number; days: number; averageSeconds: number }[] {
  const secs = new Array<number>(7).fill(0);
  const days = Array.from({ length: 7 }, () => new Set<DateKey>());
  for (const s of sessions) {
    const d = sessionDay(s);
    const w = weekday(d);
    secs[w] = secs[w]! + s.durationSeconds;
    days[w]!.add(d);
  }
  return secs
    .map((seconds, w) => ({ weekday: w, seconds, days: days[w]!.size, averageSeconds: days[w]!.size ? Math.round(seconds / days[w]!.size) : 0 }))
    .filter((x) => x.seconds > 0)
    .sort((a, b) => b.averageSeconds - a.averageSeconds || b.seconds - a.seconds);
}

/** The individual dates with the most focus time. */
export function bestDays(sessions: readonly FocusSession[], n = 3): DaySummary[] {
  const map = new Map<DateKey, DaySummary>();
  for (const s of sessions) {
    const date = sessionDay(s);
    const d = map.get(date) ?? { date, seconds: 0, completed: 0 };
    d.seconds += s.durationSeconds;
    if (s.status === 'completed') d.completed += 1;
    map.set(date, d);
  }
  return [...map.values()].sort((a, b) => b.seconds - a.seconds || compareKeys(b.date, a.date)).slice(0, n);
}

/** Consecutive days with at least one completed session, ending today (or yesterday). */
export function focusStreak(sessions: readonly FocusSession[], today: DateKey): number {
  const set = new Set(sessions.filter((s) => s.status === 'completed').map(sessionDay));
  let cursor = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(cursor)) {
    n += 1;
    cursor = addDays(cursor, -1);
  }
  return n;
}

/** Groups sessions by day, newest day first, sessions newest first. */
export function groupByDay(sessions: readonly FocusSession[]): { date: DateKey; sessions: FocusSession[]; seconds: number }[] {
  const map = new Map<DateKey, FocusSession[]>();
  for (const s of [...sessions].sort((a, b) => b.completedAt.localeCompare(a.completedAt))) {
    const d = sessionDay(s);
    const list = map.get(d) ?? [];
    list.push(s);
    map.set(d, list);
  }
  return [...map.entries()].map(([date, list]) => ({ date, sessions: list, seconds: list.reduce((sum, s) => sum + s.durationSeconds, 0) }));
}

/** "1 h 25 min", "25 min", "45 s". */
export function formatFocusTime(seconds: number): string {
  if (seconds <= 0) return '0 min';
  if (seconds < 60) return `${Math.max(0, Math.round(seconds))} s`;
  const totalMin = Math.round(seconds / 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
