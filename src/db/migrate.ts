import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Runs pending migrations based on PRAGMA user_version.
 * Each entry in `migrations` moves the schema forward by one version.
 */
export async function runMigrations(
  db: SQLiteDatabase,
  migrations: readonly ((db: SQLiteDatabase) => Promise<void>)[],
): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < migrations.length) {
    const step = migrations[version]!;
    await db.withTransactionAsync(async () => {
      await step(db);
    });
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
}
