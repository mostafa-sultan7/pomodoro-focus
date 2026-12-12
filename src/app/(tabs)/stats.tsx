import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';

import { useTimer } from '@/components/TimerProvider';
import { AppText, BarChart, Card, Divider, EmptyState, ListRow, LoadingView, Row, Screen, SectionHeader, SegmentedControl, StatCard } from '@/components/ui';
import { listSessions } from '@/db/repositories';
import { bestDays, dailySummary, focusStreak, formatFocusTime, totals, weekdayTotals } from '@/features/stats';
import { useFocusData } from '@/hooks/useAsync';
import { useWeekStart } from '@/hooks/useSettings';
import { useToday } from '@/hooks/useToday';
import { WEEKDAY_SHORT, addDays, formatDate, parts, startOfWeek, weekday } from '@/lib/date';
import { formatPercent, plural } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';

const WEEKDAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
type Range = 'week' | '30';

export default function Stats() {
  const db = useSQLiteContext();
  const today = useToday();
  const { colors, spacing } = useTheme();
  const { sessionsVersion } = useTimer();
  const [weekStart] = useWeekStart();
  const [range, setRange] = useState<Range>('week');
  const { data: sessions } = useFocusData(() => listSessions(db), [db, sessionsVersion]);
  if (!sessions) return <LoadingView />;

  if (!sessions.length) {
    return (
      <Screen>
        <EmptyState icon="stats-chart-outline" title="No statistics yet" message="Complete your first focus session and your progress will show up here." />
      </Screen>
    );
  }

  const all = totals(sessions);
  const todayTotals = dailySummary(sessions, today, today)[0]!;
  const from = range === 'week' ? startOfWeek(today, weekStart) : addDays(today, -29);
  const to = range === 'week' ? addDays(from, 6) : today;
  const days = dailySummary(sessions, from, to);
  const periodSeconds = days.reduce((s, d) => s + d.seconds, 0);
  const activeDays = days.filter((d) => d.seconds > 0).length;
  const chart = days.map((d) => ({
    label: range === 'week' ? WEEKDAY_SHORT[weekday(d.date)]! : parts(d.date).day % 5 === 0 ? String(parts(d.date).day) : '',
    value: Math.round(d.seconds / 60),
    color: d.date === today ? colors.primary : undefined,
  }));
  const weekdays = weekdayTotals(sessions).slice(0, 3);
  const best = bestDays(sessions, 3);

  return (
    <Screen>
      <Row gap={spacing.sm}>
        <StatCard label="Today" value={formatFocusTime(todayTotals.seconds)} icon="today" tone="primary" hint={plural(todayTotals.completed, 'session')} />
        <StatCard label="Streak" value={plural(focusStreak(sessions, today), 'day')} icon="flame" tone="warning" />
      </Row>
      <Row gap={spacing.sm}>
        <StatCard label="Total focus" value={formatFocusTime(all.focusSeconds)} icon="hourglass" hint="All time" />
        <StatCard label="Completed" value={String(all.completed)} icon="checkmark-done" tone="success" hint={all.completionRate === null ? undefined : `${formatPercent(all.completionRate)} completion rate`} />
      </Row>

      <SectionHeader title="Productivity" />
      <Card>
        <SegmentedControl<Range>
          value={range}
          onChange={setRange}
          options={[
            { value: 'week', label: 'This week' },
            { value: '30', label: 'Last 30 days' },
          ]}
        />
        <Row style={{ justifyContent: 'space-between', marginTop: spacing.md }}>
          <View>
            <AppText variant="heading">{formatFocusTime(periodSeconds)}</AppText>
            <AppText variant="caption" tone="muted">
              {formatDate(from, 'short')} – {formatDate(to, 'short')}
            </AppText>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <AppText variant="heading">{activeDays ? formatFocusTime(Math.round(periodSeconds / activeDays)) : '–'}</AppText>
            <AppText variant="caption" tone="muted">
              avg per active day
            </AppText>
          </View>
        </Row>
        <View style={{ marginTop: spacing.md }}>
          <BarChart data={chart} height={170} formatValue={(v) => `${v}m`} accessibilityLabel={`Focus minutes per day, ${range === 'week' ? 'this week' : 'last 30 days'}`} />
        </View>
      </Card>

      <SectionHeader title="Most productive days" />
      <Card>
        {weekdays.map((w, i) => (
          <View key={w.weekday}>
            {i ? <Divider /> : null}
            <ListRow
              title={WEEKDAY_LONG[w.weekday]!}
              subtitle={`${formatFocusTime(w.averageSeconds)} on average across ${w.days} ${w.days === 1 ? 'day' : 'days'}`}
              icon={i === 0 ? 'trophy' : 'calendar-outline'}
              iconColor={i === 0 ? colors.warning : undefined}
            />
          </View>
        ))}
        {best.length ? (
          <>
            <Divider />
            <AppText variant="label" tone="muted" style={{ marginTop: spacing.md }}>
              BEST DAYS
            </AppText>
            {best.map((d) => (
              <Row key={d.date} style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
                <AppText>{formatDate(d.date, 'medium')}</AppText>
                <AppText weight="600">{formatFocusTime(d.seconds)}</AppText>
              </Row>
            ))}
          </>
        ) : null}
      </Card>
      <AppText variant="caption" tone="subtle" align="center">
        Focus time includes time spent in cancelled sessions. Average session length: {formatFocusTime(all.averageSeconds)}.
      </AppText>
    </Screen>
  );
}
