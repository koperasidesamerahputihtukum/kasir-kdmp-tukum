import { Router } from 'express';
import { UserRole } from '../../shared/types/index.ts';
import { getDb } from '../database/connection.ts';
import {
  type AuthenticatedRequest,
  mapUserRow,
  requireAuth,
  requirePasswordChanged,
  requireRole,
  revokeAllUserSessions,
} from '../middleware/auth.ts';
import { logAudit } from '../services/auditService.ts';
import { hashPassword } from '../utils/crypto.ts';
import { nowWibIso } from '../utils/time.ts';
import {
  createUserSchema,
  resetPasswordSchema,
  updateUserSchema,
} from '../utils/validators.ts';

const router = Router();

router.use(requireAuth, requirePasswordChanged, requireRole(UserRole.ADMIN));

const USER_SELECT_COLS =
  'id, username, full_name, role, is_active, must_change_password, last_login_at, created_at, updated_at';

router.get('/', (_req, res) => {
  const rows = getDb()
    .prepare(`SELECT ${USER_SELECT_COLS} FROM users ORDER BY role ASC, id ASC`)
    .all() as Array<Parameters<typeof mapUserRow>[0]>;
  res.json({ users: rows.map(mapUserRow) });
});

router.post('/', async (req: AuthenticatedRequest, res) => {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Data pengguna tidak valid.',
      code: 'VALIDATION_ERROR',
    });
    return;
  }

  const { username, fullName, role, password, isActive } = parsed.data;
  // Kasir wajib mengganti password saat login pertama
  const mustChangePassword =
    parsed.data.mustChangePassword ?? role === UserRole.CASHIER;

  const db = getDb();
  const existing = db
    .prepare('SELECT id FROM users WHERE username = ?')
    .get(username.trim());
  if (existing) {
    res.status(409).json({
      error: 'Username sudah digunakan oleh pengguna lain.',
      code: 'USERNAME_EXISTS',
    });
    return;
  }

  const passwordHash = await hashPassword(password);
  const now = nowWibIso();
  const result = db
    .prepare(`
      INSERT INTO users (
        username, password_hash, full_name, role, is_active,
        must_change_password, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      username.trim(),
      passwordHash,
      fullName.trim(),
      role,
      isActive ? 1 : 0,
      mustChangePassword ? 1 : 0,
      now,
      now
    );

  const createdId = Number(result.lastInsertRowid);
  const created = db
    .prepare(`SELECT ${USER_SELECT_COLS} FROM users WHERE id = ?`)
    .get(createdId) as Parameters<typeof mapUserRow>[0];

  logAudit({
    userId: req.user!.id,
    username: req.user!.username,
    action: 'USER_CREATED',
    entityType: 'users',
    entityId: createdId,
    description: `Membuat akun ${role === UserRole.ADMIN ? 'Admin' : 'Kasir'}: ${username.trim()} (${fullName.trim()})`,
    ipAddress: req.ip || null,
  });

  res.status(201).json({ user: mapUserRow(created) });
});

router.patch('/:id', (req: AuthenticatedRequest, res) => {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    res.status(400).json({ error: 'ID pengguna tidak valid.' });
    return;
  }

  const parsed = updateUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Perubahan data pengguna tidak valid.',
      code: 'VALIDATION_ERROR',
    });
    return;
  }

  const db = getDb();
  const existing = db
    .prepare(`SELECT ${USER_SELECT_COLS} FROM users WHERE id = ?`)
    .get(userId) as Parameters<typeof mapUserRow>[0] | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    return;
  }

  const nextRole = parsed.data.role ?? existing.role;
  const nextActive =
    parsed.data.isActive !== undefined
      ? parsed.data.isActive
        ? 1
        : 0
      : existing.is_active;
  const nextFullName = parsed.data.fullName?.trim() ?? existing.full_name;

  // Cegah Admin menonaktifkan dirinya sendiri
  if (userId === req.user!.id && nextActive === 0) {
    res.status(400).json({
      error: 'Anda tidak dapat menonaktifkan akun Anda sendiri yang sedang aktif.',
      code: 'SELF_DEACTIVATE_FORBIDDEN',
    });
    return;
  }

  // Pastikan selalu ada minimal 1 Admin aktif
  if (existing.role === UserRole.ADMIN && (nextRole !== UserRole.ADMIN || nextActive === 0)) {
    const activeAdmins = db
      .prepare("SELECT COUNT(*) as total FROM users WHERE role = 'ADMIN' AND is_active = 1")
      .get() as { total: number };
    if (activeAdmins.total <= 1) {
      res.status(400).json({
        error: 'Harus terdapat minimal satu akun Admin aktif di sistem.',
        code: 'LAST_ADMIN_REQUIRED',
      });
      return;
    }
  }

  const now = nowWibIso();
  db.prepare(`
    UPDATE users
    SET full_name = ?, role = ?, is_active = ?, updated_at = ?
    WHERE id = ?
  `).run(nextFullName, nextRole, nextActive, now, userId);

  if (nextActive === 0) {
    revokeAllUserSessions(userId);
  }

  const updated = db
    .prepare(`SELECT ${USER_SELECT_COLS} FROM users WHERE id = ?`)
    .get(userId) as Parameters<typeof mapUserRow>[0];

  logAudit({
    userId: req.user!.id,
    username: req.user!.username,
    action: 'USER_UPDATED',
    entityType: 'users',
    entityId: userId,
    description: `Memperbarui akun ${updated.username} (Peran: ${updated.role}, Status: ${updated.is_active ? 'Aktif' : 'Nonaktif'})`,
    ipAddress: req.ip || null,
  });

  res.json({ user: mapUserRow(updated) });
});

router.post('/:id/reset-password', async (req: AuthenticatedRequest, res) => {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    res.status(400).json({ error: 'ID pengguna tidak valid.' });
    return;
  }

  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Password baru tidak valid.',
      code: 'VALIDATION_ERROR',
    });
    return;
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT id, username FROM users WHERE id = ?')
    .get(userId) as { id: number; username: string } | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    return;
  }

  const newHash = await hashPassword(parsed.data.newPassword);
  const now = nowWibIso();
  db.prepare(`
    UPDATE users
    SET password_hash = ?, must_change_password = ?, updated_at = ?
    WHERE id = ?
  `).run(newHash, parsed.data.mustChangePassword ? 1 : 0, now, userId);

  revokeAllUserSessions(userId);

  logAudit({
    userId: req.user!.id,
    username: req.user!.username,
    action: 'USER_PASSWORD_RESET',
    entityType: 'users',
    entityId: userId,
    description: `Mereset password akun ${existing.username}${parsed.data.mustChangePassword ? ' (wajib ganti saat login berikutnya)' : ''}`,
    ipAddress: req.ip || null,
  });

  res.json({ success: true });
});

export default router;
