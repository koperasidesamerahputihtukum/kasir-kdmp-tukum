import { Router } from 'express';
import { type AuthStatusResponse, UserRole } from '../../shared/types/index.ts';
import { getDb } from '../database/connection.ts';
import {
  type AuthenticatedRequest,
  clearSession,
  createSession,
  getAuthenticatedUser,
  mapUserRow,
  requireAuth,
  revokeAllUserSessions,
} from '../middleware/auth.ts';
import { logAudit } from '../services/auditService.ts';
import { hashPassword, verifyPassword } from '../utils/crypto.ts';
import { nowWibIso } from '../utils/time.ts';
import {
  changePasswordSchema,
  loginSchema,
  setupAdminSchema,
} from '../utils/validators.ts';

const router = Router();

// Pembatasan sederhana percobaan login gagal (in-memory) untuk mencegah brute-force lokal
const loginAttempts = new Map<string, { count: number; lockedUntil: number }>();
const MAX_ATTEMPTS = 5;
const LOCK_DURATION_MS = 5 * 60 * 1000;

function checkLoginLock(key: string): number {
  const entry = loginAttempts.get(key);
  if (!entry) return 0;
  if (entry.lockedUntil > Date.now()) {
    return Math.ceil((entry.lockedUntil - Date.now()) / 1000);
  }
  if (entry.lockedUntil > 0 && entry.lockedUntil <= Date.now()) {
    loginAttempts.delete(key);
  }
  return 0;
}

function recordFailedAttempt(key: string): void {
  const current = loginAttempts.get(key) ?? { count: 0, lockedUntil: 0 };
  const nextCount = current.count + 1;
  loginAttempts.set(key, {
    count: nextCount,
    lockedUntil: nextCount >= MAX_ATTEMPTS ? Date.now() + LOCK_DURATION_MS : 0,
  });
}

function hasAnyAdmin(): boolean {
  const row = getDb()
    .prepare("SELECT COUNT(*) as total FROM users WHERE role = 'ADMIN'")
    .get() as { total: number };
  return row.total > 0;
}

router.get('/status', (req, res) => {
  const needsAdminSetup = !hasAnyAdmin();
  const session = getAuthenticatedUser(req);

  const payload: AuthStatusResponse = {
    needsAdminSetup,
    authenticated: !!session,
    user: session?.user ?? null,
    serverTimeWib: nowWibIso(),
  };
  res.json(payload);
});

router.post('/setup-admin', async (req, res) => {
  if (hasAnyAdmin()) {
    res.status(409).json({
      error: 'Akun Admin pertama sudah dikonfigurasi. Pendaftaran publik dinonaktifkan.',
      code: 'ADMIN_ALREADY_EXISTS',
    });
    return;
  }

  const parsed = setupAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Data akun Admin tidak valid.',
      code: 'VALIDATION_ERROR',
    });
    return;
  }

  const { fullName, username, password } = parsed.data;
  const passwordHash = await hashPassword(password);
  const now = nowWibIso();
  const db = getDb();

  let createdUserId: number;
  try {
    const tx = db.transaction(() => {
      const check = db
        .prepare("SELECT COUNT(*) as total FROM users WHERE role = 'ADMIN'")
        .get() as { total: number };
      if (check.total > 0) {
        throw new Error('ADMIN_ALREADY_EXISTS');
      }
      const result = db
        .prepare(`
          INSERT INTO users (
            username, password_hash, full_name, role, is_active,
            must_change_password, last_login_at, created_at, updated_at
          ) VALUES (?, ?, ?, ?, 1, 0, ?, ?, ?)
        `)
        .run(username.trim(), passwordHash, fullName.trim(), UserRole.ADMIN, now, now, now);
      return Number(result.lastInsertRowid);
    });
    createdUserId = tx();
  } catch (err) {
    if (err instanceof Error && err.message === 'ADMIN_ALREADY_EXISTS') {
      res.status(409).json({
        error: 'Akun Admin pertama sudah dibuat sebelumnya.',
        code: 'ADMIN_ALREADY_EXISTS',
      });
      return;
    }
    throw err;
  }

  createSession(req, res, createdUserId);

  const userRow = db
    .prepare(
      'SELECT id, username, full_name, role, is_active, must_change_password, last_login_at, created_at, updated_at FROM users WHERE id = ?'
    )
    .get(createdUserId) as Parameters<typeof mapUserRow>[0];

  logAudit({
    userId: createdUserId,
    username: userRow.username,
    action: 'ADMIN_INITIAL_SETUP',
    entityType: 'users',
    entityId: createdUserId,
    description: `Inisialisasi akun Admin pertama: ${userRow.username}`,
    ipAddress: req.ip || null,
  });

  res.status(201).json({ user: mapUserRow(userRow) });
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Username dan password wajib diisi.',
      code: 'VALIDATION_ERROR',
    });
    return;
  }

  const { username, password } = parsed.data;
  const lockKey = `${req.ip || 'local'}:${username.toLowerCase()}`;
  const remainingSeconds = checkLoginLock(lockKey);
  if (remainingSeconds > 0) {
    res.status(429).json({
      error: `Terlalu banyak percobaan gagal. Silakan coba lagi dalam ${Math.ceil(remainingSeconds / 60)} menit.`,
      code: 'TOO_MANY_ATTEMPTS',
    });
    return;
  }

  const db = getDb();
  const userRow = db
    .prepare(`
      SELECT id, username, password_hash, full_name, role, is_active,
             must_change_password, last_login_at, created_at, updated_at
      FROM users
      WHERE username = ?
    `)
    .get(username.trim()) as
    | (Parameters<typeof mapUserRow>[0] & { password_hash: string })
    | undefined;

  if (!userRow) {
    recordFailedAttempt(lockKey);
    logAudit({
      username: username.trim(),
      action: 'LOGIN_FAILED',
      entityType: 'users',
      description: `Percobaan login gagal untuk username tidak dikenal: ${username.trim()}`,
      ipAddress: req.ip || null,
    });
    res.status(401).json({
      error: 'Username atau password salah.',
      code: 'INVALID_CREDENTIALS',
    });
    return;
  }

  const passwordValid = await verifyPassword(password, userRow.password_hash);
  if (!passwordValid) {
    recordFailedAttempt(lockKey);
    logAudit({
      userId: userRow.id,
      username: userRow.username,
      action: 'LOGIN_FAILED',
      entityType: 'users',
      entityId: userRow.id,
      description: `Percobaan login gagal (password salah): ${userRow.username}`,
      ipAddress: req.ip || null,
    });
    res.status(401).json({
      error: 'Username atau password salah.',
      code: 'INVALID_CREDENTIALS',
    });
    return;
  }

  if (userRow.is_active !== 1) {
    logAudit({
      userId: userRow.id,
      username: userRow.username,
      action: 'LOGIN_BLOCKED_INACTIVE',
      entityType: 'users',
      entityId: userRow.id,
      description: `Login ditolak karena akun nonaktif: ${userRow.username}`,
      ipAddress: req.ip || null,
    });
    res.status(403).json({
      error: 'Akun Anda sedang dinonaktifkan. Hubungi Admin koperasi.',
      code: 'ACCOUNT_INACTIVE',
    });
    return;
  }

  loginAttempts.delete(lockKey);
  const now = nowWibIso();
  db.prepare('UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?').run(
    now,
    now,
    userRow.id
  );

  createSession(req, res, userRow.id);

  logAudit({
    userId: userRow.id,
    username: userRow.username,
    action: 'LOGIN_SUCCESS',
    entityType: 'users',
    entityId: userRow.id,
    description: `${userRow.role === UserRole.ADMIN ? 'Admin' : 'Kasir'} berhasil masuk: ${userRow.username}`,
    ipAddress: req.ip || null,
  });

  res.json({
    user: mapUserRow({ ...userRow, last_login_at: now, updated_at: now }),
  });
});

router.post('/logout', (req: AuthenticatedRequest, res) => {
  const session = getAuthenticatedUser(req);
  clearSession(req, res);

  if (session) {
    logAudit({
      userId: session.user.id,
      username: session.user.username,
      action: 'LOGOUT',
      entityType: 'users',
      entityId: session.user.id,
      description: `Pengguna keluar dari sistem: ${session.user.username}`,
      ipAddress: req.ip || null,
    });
  }

  res.json({ success: true });
});

router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

router.post('/change-password', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Data password baru tidak valid.',
      code: 'VALIDATION_ERROR',
    });
    return;
  }

  const user = req.user!;
  const db = getDb();
  const row = db
    .prepare('SELECT password_hash FROM users WHERE id = ?')
    .get(user.id) as { password_hash: string } | undefined;

  if (!row) {
    res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    return;
  }

  const validCurrent = await verifyPassword(parsed.data.currentPassword, row.password_hash);
  if (!validCurrent) {
    res.status(400).json({
      error: 'Password saat ini tidak sesuai.',
      code: 'INVALID_CURRENT_PASSWORD',
    });
    return;
  }

  const newHash = await hashPassword(parsed.data.newPassword);
  const now = nowWibIso();
  db.prepare(`
    UPDATE users
    SET password_hash = ?, must_change_password = 0, updated_at = ?
    WHERE id = ?
  `).run(newHash, now, user.id);

  // Hapus sesi lama dan terbitkan sesi baru agar pergantian kredensial aman
  revokeAllUserSessions(user.id);
  createSession(req, res, user.id);

  const updatedRow = db
    .prepare(
      'SELECT id, username, full_name, role, is_active, must_change_password, last_login_at, created_at, updated_at FROM users WHERE id = ?'
    )
    .get(user.id) as Parameters<typeof mapUserRow>[0];

  logAudit({
    userId: user.id,
    username: user.username,
    action: 'PASSWORD_CHANGED',
    entityType: 'users',
    entityId: user.id,
    description: `Pengguna mengganti password akun: ${user.username}`,
    ipAddress: req.ip || null,
  });

  res.json({ user: mapUserRow(updatedRow) });
});

export default router;
