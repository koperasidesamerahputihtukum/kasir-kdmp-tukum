import 'dotenv/config';
import readline from 'readline';
import { closeDb, getDb, getDbPath } from '../server/database/connection.ts';
import { runMigrations } from '../server/database/migrations/index.ts';
import { seedDefaults } from '../server/database/seed.ts';
import { logAudit } from '../server/services/auditService.ts';
import { hashPassword } from '../server/utils/crypto.ts';
import { nowWibIso } from '../server/utils/time.ts';
import { UserRole } from '../shared/types/index.ts';

function ask(rl: readline.Interface, question: string): Promise<string> {
  return new Promise((resolve) => rl.question(question, (ans) => resolve(ans.trim())));
}

async function main() {
  const db = getDb();
  runMigrations(db);
  seedDefaults(db);

  const existingAdmin = db
    .prepare("SELECT COUNT(*) as total FROM users WHERE role = 'ADMIN'")
    .get() as { total: number };

  console.log(`\nKDMP TUKUM MART — Inisialisasi Admin Pertama`);
  console.log(`Database SQLite: ${getDbPath()}\n`);

  if (existingAdmin.total > 0) {
    console.log('Akun Admin sudah terdaftar di database. Tidak ada perubahan dilakukan.');
    closeDb();
    process.exit(0);
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    const fullName = await ask(rl, 'Nama lengkap Admin: ');
    const username = await ask(rl, 'Username Admin (huruf/angka, min 3 karakter): ');
    const password = await ask(rl, 'Password Admin (min 8 karakter): ');
    const confirmPassword = await ask(rl, 'Ulangi Password Admin: ');

    if (fullName.length < 2) {
      throw new Error('Nama lengkap minimal 2 karakter.');
    }
    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username)) {
      throw new Error('Format username tidak valid.');
    }
    if (password.length < 8) {
      throw new Error('Password minimal 8 karakter.');
    }
    if (password !== confirmPassword) {
      throw new Error('Konfirmasi password tidak cocok.');
    }

    const passwordHash = await hashPassword(password);
    const now = nowWibIso();
    const res = db
      .prepare(`
        INSERT INTO users (
          username, password_hash, full_name, role, is_active,
          must_change_password, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 1, 0, ?, ?)
      `)
      .run(username, passwordHash, fullName, UserRole.ADMIN, now, now);

    logAudit({
      userId: Number(res.lastInsertRowid),
      username,
      action: 'ADMIN_INITIAL_SETUP_CLI',
      entityType: 'users',
      entityId: Number(res.lastInsertRowid),
      description: `Inisialisasi akun Admin pertama melalui CLI: ${username}`,
    });

    console.log(`\nBerhasil! Akun Admin "${username}" telah disimpan secara aman di SQLite.`);
  } finally {
    rl.close();
    closeDb();
  }
}

main().catch((err) => {
  console.error('\nGagal:', err instanceof Error ? err.message : err);
  closeDb();
  process.exit(1);
});
