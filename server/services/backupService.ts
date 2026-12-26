import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import type { BackupFileInfo, BackupRestoreResult } from '../../shared/types/index.ts';
import { getBackupDir, getDb, getDbPath, reopenDb } from '../database/connection.ts';
import { runMigrations } from '../database/migrations/index.ts';
import { seedDefaults } from '../database/seed.ts';
import { fileTimestampWib } from '../utils/time.ts';

const SAFE_BACKUP_FILENAME_RE = /^[a-zA-Z0-9._-]+\.sqlite$/;
const REQUIRED_TABLES = ['users', 'products', 'sales', 'purchases', 'settings', 'audit_logs'];
const SQLITE_HEADER = 'SQLite format 3\0';

let autoBackupTimer: NodeJS.Timeout | null = null;

function ensureBackupDir(): string {
  const dir = getBackupDir();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

/** Strict path traversal protection for backup filenames */
export function resolveSafeBackupPath(filename: string): string {
  const baseName = path.basename(filename);
  if (!SAFE_BACKUP_FILENAME_RE.test(baseName) || baseName !== filename) {
    throw new Error('Nama file backup tidak valid.');
  }
  const dir = ensureBackupDir();
  const resolved = path.resolve(dir, baseName);
  if (!resolved.startsWith(dir + path.sep)) {
    throw new Error('Akses path backup ditolak.');
  }
  return resolved;
}

function classifyBackupType(filename: string): BackupFileInfo['type'] {
  if (filename.startsWith('kdmp_manual_')) return 'manual';
  if (filename.startsWith('kdmp_auto_')) return 'auto';
  if (filename.startsWith('kdmp_prerestore_')) return 'pre-restore';
  return 'other';
}

export async function createBackup(
  prefix: 'manual' | 'auto' | 'prerestore' = 'manual'
): Promise<BackupFileInfo> {
  const dir = ensureBackupDir();
  const db = getDb();
  const ts = fileTimestampWib();
  let filename = `kdmp_${prefix}_${ts}.sqlite`;
  let destination = path.resolve(dir, filename);

  // Hindari tabrakan jika dua backup dibuat pada detik yang sama
  let suffix = 1;
  while (fs.existsSync(destination)) {
    filename = `kdmp_${prefix}_${ts}_${suffix}.sqlite`;
    destination = path.resolve(dir, filename);
    suffix += 1;
  }

  await db.backup(destination);
  const stat = fs.statSync(destination);

  if (prefix === 'auto') {
    pruneAutoBackups();
  }

  return {
    filename,
    sizeBytes: stat.size,
    createdAt: stat.mtime.toISOString(),
    type: classifyBackupType(filename),
  };
}

export function pruneAutoBackups(): void {
  const db = getDb();
  const row = db
    .prepare("SELECT value FROM settings WHERE key = 'max_backup_files'")
    .get() as { value: string } | undefined;
  const maxFiles = Math.max(5, Math.min(200, Number(row?.value) || 30));

  const autoFiles = listBackups()
    .filter((f) => f.type === 'auto')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  for (const file of autoFiles.slice(maxFiles)) {
    try {
      const target = resolveSafeBackupPath(file.filename);
      if (fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
    } catch {
      // Abaikan kegagalan hapus file lama
    }
  }
}

export function listBackups(): BackupFileInfo[] {
  const dir = ensureBackupDir();
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: BackupFileInfo[] = [];

  for (const entry of entries) {
    if (!entry.isFile() || !SAFE_BACKUP_FILENAME_RE.test(entry.name)) continue;
    const fullPath = path.resolve(dir, entry.name);
    if (!fullPath.startsWith(dir + path.sep)) continue;
    const stat = fs.statSync(fullPath);
    files.push({
      filename: entry.name,
      sizeBytes: stat.size,
      createdAt: stat.mtime.toISOString(),
      type: classifyBackupType(entry.name),
    });
  }

  return files.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function validateBackupFile(filePath: string): {
  integrityCheck: string;
  tableCounts: Record<string, number>;
} {
  if (!fs.existsSync(filePath)) {
    throw new Error('File backup tidak ditemukan.');
  }

  const stat = fs.statSync(filePath);
  if (stat.size < 4096) {
    throw new Error('Ukuran file backup tidak valid atau terlalu kecil.');
  }

  // Periksa header magic SQLite
  const fd = fs.openSync(filePath, 'r');
  try {
    const headerBuf = Buffer.alloc(16);
    fs.readSync(fd, headerBuf, 0, 16, 0);
    if (headerBuf.toString('utf-8') !== SQLITE_HEADER) {
      throw new Error('File bukan database SQLite yang valid.');
    }
  } finally {
    fs.closeSync(fd);
  }

  // Buka dalam mode read-only untuk validasi integritas & skema
  const testDb = new Database(filePath, { readonly: true, fileMustExist: true });
  try {
    const integrity = testDb.pragma('integrity_check', { simple: true }) as string;
    if (String(integrity).toLowerCase() !== 'ok') {
      throw new Error(`Pemeriksaan integritas SQLite gagal: ${integrity}`);
    }

    const tables = (
      testDb
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all() as Array<{ name: string }>
    ).map((t) => t.name);

    const missing = REQUIRED_TABLES.filter((t) => !tables.includes(t));
    if (missing.length > 0) {
      throw new Error(
        `Struktur database backup tidak sesuai. Tabel hilang: ${missing.join(', ')}`
      );
    }

    const tableCounts: Record<string, number> = {};
    for (const table of REQUIRED_TABLES) {
      const countRow = testDb
        .prepare(`SELECT COUNT(*) as total FROM "${table}"`)
        .get() as { total: number };
      tableCounts[table] = countRow.total;
    }

    return { integrityCheck: 'ok', tableCounts };
  } finally {
    testDb.close();
  }
}

export async function restoreFromBackupFile(
  sourcePath: string,
  label: string
): Promise<BackupRestoreResult> {
  // 1. Validasi file backup sebelum menyentuh database aktif
  const validation = validateBackupFile(sourcePath);

  // 2. Buat backup pengaman dari database aktif saat ini
  const safety = await createBackup('prerestore');

  // 3. Ganti file database aktif dengan aman
  const dbPath = getDbPath();
  const stagingPath = `${dbPath}.restoring`;
  fs.copyFileSync(sourcePath, stagingPath);

  // Tutup koneksi aktif dan bersihkan file WAL/SHM lama
  const currentDb = getDb();
  try {
    currentDb.pragma('wal_checkpoint(TRUNCATE)');
  } catch {
    // Abaikan
  }
  currentDb.close();

  for (const suffix of ['-wal', '-shm']) {
    const auxPath = `${dbPath}${suffix}`;
    if (fs.existsSync(auxPath)) {
      fs.unlinkSync(auxPath);
    }
  }

  // Atomic swap
  fs.renameSync(stagingPath, dbPath);

  // Buka kembali koneksi & pastikan migrasi terbaru diterapkan
  const restoredDb = reopenDb();
  runMigrations(restoredDb);
  seedDefaults(restoredDb);

  return {
    restoredFrom: label,
    safetyBackup: safety.filename,
    integrityCheck: validation.integrityCheck,
    tableCounts: validation.tableCounts,
  };
}

export function deleteBackup(filename: string): void {
  const target = resolveSafeBackupPath(filename);
  if (!fs.existsSync(target)) {
    throw new Error('File backup tidak ditemukan.');
  }
  fs.unlinkSync(target);
}

export function scheduleAutoBackup(): void {
  if (autoBackupTimer) {
    clearInterval(autoBackupTimer);
    autoBackupTimer = null;
  }

  const db = getDb();
  const row = db
    .prepare("SELECT value FROM settings WHERE key = 'auto_backup_interval_minutes'")
    .get() as { value: string } | undefined;

  const minutes = Number(row?.value ?? process.env.AUTO_BACKUP_INTERVAL_MINUTES ?? 360);
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return;
  }

  const clampedMinutes = Math.max(15, Math.min(10080, minutes));
  const intervalMs = clampedMinutes * 60 * 1000;

  autoBackupTimer = setInterval(() => {
    createBackup('auto').catch((err) => {
      console.error('[AUTO_BACKUP_ERROR]', err);
    });
  }, intervalMs);

  // Jangan menahan proses Node saat shutdown
  autoBackupTimer.unref();
}

export function stopAutoBackup(): void {
  if (autoBackupTimer) {
    clearInterval(autoBackupTimer);
    autoBackupTimer = null;
  }
}
