import { Router } from 'express';
import { type AppSettings, UserRole } from '../../shared/types/index.ts';
import { getDb } from '../database/connection.ts';
import {
  type AuthenticatedRequest,
  requireAuth,
  requirePasswordChanged,
  requireRole,
} from '../middleware/auth.ts';
import { logAudit } from '../services/auditService.ts';
import { scheduleAutoBackup } from '../services/backupService.ts';
import { nowWibIso } from '../utils/time.ts';
import { updateSettingsSchema } from '../utils/validators.ts';

const router = Router();

router.use(requireAuth, requirePasswordChanged);

function loadSettings(): AppSettings {
  const rows = getDb()
    .prepare('SELECT key, value FROM settings')
    .all() as Array<{ key: string; value: string }>;

  const map: Record<string, string> = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }

  return {
    store_name: map.store_name || 'KDMP TUKUM MART',
    store_tagline: map.store_tagline || 'Koperasi Desa Merah Putih Tukum',
    store_address: map.store_address || '',
    store_phone: map.store_phone || '',
    receipt_paper_width: map.receipt_paper_width === '80' ? '80' : '58',
    receipt_header: map.receipt_header || '',
    receipt_footer: map.receipt_footer || '',
    currency_symbol: map.currency_symbol || 'Rp',
    timezone: map.timezone || 'Asia/Jakarta',
    auto_backup_interval_minutes: map.auto_backup_interval_minutes || '360',
    max_backup_files: map.max_backup_files || '30',
  };
}

// Endpoint publik untuk informasi dasar struk bagi kasir yang sudah login
router.get('/public', (_req, res) => {
  const s = loadSettings();
  res.json({
    store_name: s.store_name,
    store_tagline: s.store_tagline,
    store_address: s.store_address,
    store_phone: s.store_phone,
    receipt_paper_width: s.receipt_paper_width,
    receipt_header: s.receipt_header,
    receipt_footer: s.receipt_footer,
    currency_symbol: s.currency_symbol,
    timezone: s.timezone,
  });
});

router.get('/', requireRole(UserRole.ADMIN), (_req, res) => {
  res.json({ settings: loadSettings() });
});

router.put('/', requireRole(UserRole.ADMIN), (req: AuthenticatedRequest, res) => {
  const parsed = updateSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Pengaturan tidak valid.',
      code: 'VALIDATION_ERROR',
    });
    return;
  }

  const db = getDb();
  const now = nowWibIso();
  const entries = Object.entries(parsed.data).filter(
    ([, value]) => value !== undefined
  ) as Array<[string, string]>;

  if (entries.length === 0) {
    res.json({ settings: loadSettings() });
    return;
  }

  const upsert = db.prepare(`
    INSERT INTO settings (key, value, updated_by, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      value = excluded.value,
      updated_by = excluded.updated_by,
      updated_at = excluded.updated_at
  `);

  const tx = db.transaction(() => {
    for (const [key, value] of entries) {
      upsert.run(key, value, req.user!.id, now);
    }
  });
  tx();

  if (
    entries.some(
      ([k]) => k === 'auto_backup_interval_minutes' || k === 'max_backup_files'
    )
  ) {
    scheduleAutoBackup();
  }

  logAudit({
    userId: req.user!.id,
    username: req.user!.username,
    action: 'SETTINGS_UPDATED',
    entityType: 'settings',
    description: `Memperbarui pengaturan aplikasi (${entries.map(([k]) => k).join(', ')})`,
    ipAddress: req.ip || null,
  });

  res.json({ settings: loadSettings() });
});

export default router;
