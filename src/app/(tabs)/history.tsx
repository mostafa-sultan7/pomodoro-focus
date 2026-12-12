import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useTimer } from '@/components/TimerProvider';
import { AppText, Badge, Button, Card, Divider, EmptyState, LoadingView, Row, Screen, SectionHeader, SegmentedControl, Sheet, TextField } from '@/components/ui';
import { deleteSession, listSessions, updateSessionTitle } from '@/db/repositories';
import { formatFocusTime, groupByDay, sessionDay } from '@/features/stats';
import { useFocusData } from '@/hooks/useAsync';
import { useToday } from '@/hooks/useToday';
import { confirmDestructive } from '@/lib/confirm';
import { formatDate, formatTime, relativeDay } from '@/lib/date';
import { useTheme } from '@/theme/ThemeProvider';
import type { FocusSession } from '@/types';

type Filter = 'all' | 'completed' | 'cancelled';

export default function History() {
  const db = useSQLiteContext();
  const today = useToday();
  const { spacing } = useTheme();
  const { sessionsVersion } = useTimer();
  const [filter, setFilter] = useState<Filter>('all');
  const [editing, setEditing] = useState<FocusSession | null>(null);
  const [title, setTitle] = useState('');
  const { data, reload } = useFocusData(() => listSessions(db), [db, sessionsVersion]);
  if (!data) return <LoadingView />;

  const shown = data.filter((s) => filter === 'all' || s.status === filter);
  const groups = groupByDay(shown);

  return (
    <Screen>
      <SegmentedControl<Filter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All' },
          { value: 'completed', label: 'Completed' },
          { value: 'cancelled', label: 'Cancelled' },
        ]}
      />
      {!groups.length ? (
        <EmptyState
          icon="time-outline"
          title={data.length ? 'No sessions match' : 'No focus sessions yet'}
          message={data.length ? 'Try another filter.' : 'Finished and cancelled focus sessions appear here, grouped by day.'}
        />
      ) : (
        groups.map((g) => (
          <View key={g.date} style={{ gap: spacing.sm }}>
            <SectionHeader title={`${relativeDay(g.date, today)} · ${formatFocusTime(g.seconds)}`} />
            <Card>
              {g.sessions.map((s, i) => (
                <View key={s.id}>
                  {i ? <Divider /> : null}
                  <Pressable
                    onPress={() => {
                      setEditing(s);
                      setTitle(s.taskTitle);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${s.taskTitle || 'Untitled focus'}, ${formatFocusTime(s.durationSeconds)}, ${s.status}. Edit`}
                    style={({ pressed }) => ({ paddingVertical: spacing.md, minHeight: 56, opacity: pressed ? 0.6 : 1 })}
                  >
                    <Row gap={spacing.md}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <AppText variant="subheading" numberOfLines={1} tone={s.taskTitle ? 'default' : 'muted'}>
                          {s.taskTitle || 'Untitled focus'}
                        </AppText>
                        <AppText variant="caption" tone="muted">
                          {formatTime(new Date(s.startedAt))} – {formatTime(new Date(s.completedAt))}
                        </AppText>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 4 }}>
                        <AppText variant="subheading">{formatFocusTime(s.durationSeconds)}</AppText>
                        {s.status === 'cancelled' ? <Badge label="Cancelled" tone="muted" /> : s.durationSeconds < s.plannedSeconds ? <Badge label="Ended early" tone="warning" /> : null}
                      </View>
                    </Row>
                  </Pressable>
                </View>
              ))}
            </Card>
          </View>
        ))
      )}

      <Sheet visible={!!editing} onClose={() => setEditing(null)} title="Focus session">
        {editing ? (
          <View style={{ gap: spacing.md }}>
            <AppText tone="muted">
              {formatDate(sessionDay(editing), 'long')} · {formatTime(new Date(editing.startedAt))}–
              {formatTime(new Date(editing.completedAt))} · {formatFocusTime(editing.durationSeconds)} of {formatFocusTime(editing.plannedSeconds)}
            </AppText>
            <TextField label="Task" placeholder="What did you work on?" value={title} onChangeText={setTitle} maxLength={80} />
            <Button
              title="Save"
              onPress={async () => {
                await updateSessionTitle(db, editing.id, title);
                setEditing(null);
                await reload();
              }}
            />
            <Button
              title="Delete session"
              variant="danger"
              icon="trash-outline"
              onPress={async () => {
                if (await confirmDestructive('Delete this session?', 'It will be removed from your history and statistics.')) {
                  await deleteSession(db, editing.id);
                  setEditing(null);
                  await reload();
                }
              }}
            />
          </View>
        ) : null}
      </Sheet>
    </Screen>
  );
}
