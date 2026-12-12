import type { SQLiteDatabase } from 'expo-sqlite';

import type { FinishedFocus } from '@/features/timer';
import type { FocusSession, SessionStatus } from '@/types';

interface Row {
  id: string;
  task_title: string;
  duration_seconds: number;
  planned_seconds: number;
  started_at: string;
  completed_at: string;
  status: SessionStatus;
}

function toSession(r: Row): FocusSession {
  return {
    id: r.id,
    taskTitle: r.task_title,
    durationSeconds: r.duration_seconds,
    plannedSeconds: r.planned_seconds,
    startedAt: r.started_at,
    completedAt: r.completed_at,
    status: r.status,
  };
}

/**
 * Saves finished focus sessions. The id is derived from the start time so the
 * same session can never be written twice (e.g. if the app catches up twice).
 */
export async function recordSessions(db: SQLiteDatabase, items: readonly FinishedFocus[]): Promise<void> {
  if (!items.length) return;
  await db.withTransactionAsync(async () => {
    for (const f of items) {
      await db.runAsync(
        `INSERT OR IGNORE INTO focus_sessions (id, task_title, duration_seconds, planned_seconds, started_at, completed_at, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        `fs-${f.startedAt}`,
        f.taskTitle.trim(),
        Math.round(f.focusedMs / 1000),
        Math.max(1, Math.round(f.plannedMs / 1000)),
        new Date(f.startedAt).toISOString(),
        new Date(f.endedAt).toISOString(),
        f.status,
      );
    }
  });
}

export async function listSessions(db: SQLiteDatabase, sinceIso?: string): Promise<FocusSession[]> {
  const rows = sinceIso
    ? await db.getAllAsync<Row>('SELECT * FROM focus_sessions WHERE completed_at >= ? ORDER BY completed_at DESC', sinceIso)
    : await db.getAllAsync<Row>('SELECT * FROM focus_sessions ORDER BY completed_at DESC');
  return rows.map(toSession);
}

export async function updateSessionTitle(db: SQLiteDatabase, id: string, title: string): Promise<void> {
  await db.runAsync('UPDATE focus_sessions SET task_title = ? WHERE id = ?', title.trim(), id);
}

export async function deleteSession(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM focus_sessions WHERE id = ?', id);
}

export async function deleteAllSessions(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM focus_sessions');
}

/** Recent distinct task titles, for quick re-use. */
export async function recentTaskTitles(db: SQLiteDatabase, limit = 6): Promise<string[]> {
  const rows = await db.getAllAsync<{ task_title: string }>(
    `SELECT task_title FROM focus_sessions WHERE task_title <> '' GROUP BY task_title ORDER BY MAX(completed_at) DESC LIMIT ?`,
    limit,
  );
  return rows.map((r) => r.task_title);
}

