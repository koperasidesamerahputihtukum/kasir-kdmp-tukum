import type Database from 'better-sqlite3';
import { nowWibIso } from '../../utils/time.ts';
import { migration001 } from './001_initial_schema.ts';

interface Migration {
  version: string;
  name: string;
  up(db: Database.Database): void;
}

const MIGRATIONS: Migration[] = [migration001];

export function runMigrations(db: Database.Database): string[] {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      version TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedStmt = db.prepare('SELECT version FROM schema_migrations');
  const appliedVersions = new Set<string>(
    (appliedStmt.all() as Array<{ version: string }>).map((row) => row.version)
  );

  const insertMigration = db.prepare(
    'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)'
  );

  const newlyApplied: string[] = [];

  for (const migration of MIGRATIONS) {
    if (appliedVersions.has(migration.version)) {
      continue;
    }

    const applyTx = db.transaction(() => {
      migration.up(db);
      insertMigration.run(migration.version, migration.name, nowWibIso());
    });
    applyTx();
    newlyApplied.push(`${migration.version}_${migration.name}`);
  }

  return newlyApplied;
}
