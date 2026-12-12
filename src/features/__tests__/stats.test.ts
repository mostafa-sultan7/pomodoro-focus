import type { FocusSession } from '@/types';

import { bestDays, dailySummary, focusStreak, formatFocusTime, groupByDay, totals, weekdayTotals } from '../stats';

// Build sessions at local noon so the local day is unambiguous in any time zone.
function at(date: string, hour = 12): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y!, m! - 1, d!, hour, 0, 0).toISOString();
}
let n = 0;
function session(date: string, minutes: number, status: FocusSession['status'] = 'completed', hour = 12): FocusSession {
  n += 1;
  return { id: `s${n}`, taskTitle: '', durationSeconds: minutes * 60, plannedSeconds: 25 * 60, startedAt: at(date, hour - 1), completedAt: at(date, hour), status };
}

const data = [
  session('2026-03-09', 25), // Monday
  session('2026-03-09', 25),
  session('2026-03-10', 25), // Tuesday
  session('2026-03-10', 10, 'cancelled'),
  session('2026-03-16', 50), // Monday
  session('2026-03-17', 25), // Tuesday
];

describe('totals', () => {
  it('sums focus time and counts completed vs cancelled', () => {
    expect(totals(data)).toEqual({ focusSeconds: 160 * 60, completed: 5, cancelled: 1, completionRate: 5 / 6, averageSeconds: 30 * 60 });
    expect(totals([])).toEqual({ focusSeconds: 0, completed: 0, cancelled: 0, completionRate: null, averageSeconds: 0 });
  });
});

describe('dailySummary', () => {
  it('includes empty days in range', () => {
    const d = dailySummary(data, '2026-03-09', '2026-03-12');
    expect(d.map((x) => [x.date, x.seconds / 60, x.completed])).toEqual([
      ['2026-03-09', 50, 2],
      ['2026-03-10', 35, 1],
      ['2026-03-11', 0, 0],
      ['2026-03-12', 0, 0],
    ]);
  });
});

describe('productive days', () => {
  it('ranks weekdays by average focus per active day', () => {
    const w = weekdayTotals(data);
    expect(w[0]).toEqual({ weekday: 1, seconds: 100 * 60, days: 2, averageSeconds: 50 * 60 });
    expect(w[1]).toMatchObject({ weekday: 2, days: 2 });
    expect(w).toHaveLength(2);
  });

  it('finds the best individual days', () => {
    expect(bestDays(data, 2).map((d) => d.date)).toEqual(['2026-03-16', '2026-03-09']);
  });
});

describe('focusStreak', () => {
  it('counts consecutive days with completed sessions', () => {
    expect(focusStreak(data, '2026-03-17')).toBe(2);
    expect(focusStreak(data, '2026-03-18')).toBe(2);
    expect(focusStreak(data, '2026-03-19')).toBe(0);
    expect(focusStreak([session('2026-03-20', 5, 'cancelled')], '2026-03-20')).toBe(0);
  });
});

describe('groupByDay', () => {
  it('groups newest first', () => {
    const g = groupByDay(data);
    expect(g.map((x) => x.date)).toEqual(['2026-03-17', '2026-03-16', '2026-03-10', '2026-03-09']);
    expect(g[2]!.seconds).toBe(35 * 60);
  });
});

describe('formatFocusTime', () => {
  it('formats durations', () => {
    expect(formatFocusTime(0)).toBe('0 min');
    expect(formatFocusTime(30)).toBe('30 s');
    expect(formatFocusTime(25 * 60)).toBe('25 min');
    expect(formatFocusTime(85 * 60)).toBe('1 h 25 min');
    expect(formatFocusTime(120 * 60)).toBe('2 h');
  });
});
