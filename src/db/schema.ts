import type { SQLiteDatabase } from 'expo-sqlite';

import { runMigrations } from './migrate';

const migrations = [
  async (db: SQLiteDatabase) => {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS focus_sessions (
        id TEXT PRIMARY KEY NOT NULL,
        task_title TEXT NOT NULL DEFAULT '',
        duration_seconds INTEGER NOT NULL CHECK (duration_seconds >= 0),
        planned_seconds INTEGER NOT NULL CHECK (planned_seconds > 0),
        started_at TEXT NOT NULL,
        completed_at TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('completed', 'cancelled'))
      );
      CREATE INDEX IF NOT EXISTS idx_fs_completed ON focus_sessions(completed_at);
    `);
  },
];

export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  await runMigrations(db, migrations);
}
