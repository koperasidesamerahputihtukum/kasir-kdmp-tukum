import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const PROJECT_ROOT = path.resolve(process.cwd());

export function getDbPath(): string {
  const raw = process.env.DB_PATH || './data/kdmp_tukum_mart.sqlite';
  return path.isAbsolute(raw) ? path.normalize(raw) : path.resolve(PROJECT_ROOT, raw);
}

export function getBackupDir(): string {
  const raw = process.env.BACKUP_DIR || './data/backups';
  return path.isAbsolute(raw) ? path.normalize(raw) : path.resolve(PROJECT_ROOT, raw);
}

let dbInstance: Database.Database | null = null;

function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

export function openDatabase(dbPath: string = getDbPath()): Database.Database {
  ensureDir(path.dirname(dbPath));
  ensureDir(getBackupDir());

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  db.pragma('temp_store = MEMORY');
  return db;
}

export function getDb(): Database.Database {
  if (!dbInstance) {
    dbInstance = openDatabase();
  }
  return dbInstance;
}

export function closeDb(): void {
  if (dbInstance) {
    try {
      dbInstance.pragma('wal_checkpoint(TRUNCATE)');
    } catch {
      // Abaikan jika sudah tertutup
    }
    dbInstance.close();
    dbInstance = null;
  }
}

export function reopenDb(): Database.Database {
  closeDb();
  dbInstance = openDatabase();
  return dbInstance;
}

export function getDatabaseStats(): {
  sizeBytes: number;
  walMode: boolean;
} {
  const db = getDb();
  const dbPath = getDbPath();
  let sizeBytes = 0;
  try {
    sizeBytes = fs.statSync(dbPath).size;
  } catch {
    sizeBytes = 0;
  }
  const modeRow = db.pragma('journal_mode', { simple: true }) as string;
  return {
    sizeBytes,
    walMode: String(modeRow).toLowerCase() === 'wal',
  };
}
