import express, { Router } from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { UserRole } from '../../shared/types/index.ts';
import { getDatabaseStats } from '../database/connection.ts';
import {
  type AuthenticatedRequest,
  requireAuth,
  requirePasswordChanged,
  requireRole,
} from '../middleware/auth.ts';
import { logAudit } from '../services/auditService.ts';
import {
  createBackup,
  deleteBackup,
  listBackups,
  resolveSafeBackupPath,
  restoreFromBackupFile,
  validateBackupFile,
} from '../services/backupService.ts';

const router = Router();

router.use(requireAuth, requirePasswordChanged, requireRole(UserRole.ADMIN));

router.get('/', (_req, res) => {
  const backups = listBackups();
  const dbStats = getDatabaseStats();
  res.json({
    backups,
    database: {
      sizeBytes: dbStats.sizeBytes,
      walMode: dbStats.walMode,
    },
  });
});

router.post('/', async (req: AuthenticatedRequest, res) => {
  const backup = await createBackup('manual');

  logAudit({
    userId: req.user!.id,
    username: req.user!.username,
    action: 'BACKUP_CREATED',
    entityType: 'backup',
    entityId: backup.filename,
    description: `Membuat backup database manual: ${backup.filename}`,
    ipAddress: req.ip || null,
  });

  res.status(201).json({ backup });
});

router.get('/:filename/download', (req: AuthenticatedRequest, res) => {
  try {
    const filePath = resolveSafeBackupPath(String(req.params.filename));
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'File backup tidak ditemukan.' });
      return;
    }
    res.download(filePath, path.basename(filePath));
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Nama file backup tidak valid.',
    });
  }
});

router.post('/:filename/validate', (req, res) => {
  try {
    const filePath = resolveSafeBackupPath(String(req.params.filename));
    const validation = validateBackupFile(filePath);
    res.json({ valid: true, ...validation });
  } catch (err) {
    res.status(400).json({
      valid: false,
      error: err instanceof Error ? err.message : 'Validasi file backup gagal.',
    });
  }
});

router.post('/restore', async (req: AuthenticatedRequest, res) => {
  const filename = typeof req.body?.filename === 'string' ? req.body.filename : '';
  if (!filename) {
    res.status(400).json({ error: 'Nama file backup wajib dipilih.' });
    return;
  }

  try {
    const sourcePath = resolveSafeBackupPath(filename);
    const result = await restoreFromBackupFile(sourcePath, filename);

    logAudit({
      userId: req.user!.id,
      username: req.user!.username,
      action: 'BACKUP_RESTORED',
      entityType: 'backup',
      entityId: filename,
      description: `Memulihkan database dari backup: ${filename} (backup pengaman: ${result.safetyBackup})`,
      ipAddress: req.ip || null,
    });

    res.json({ result });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Pemulihan database gagal.',
    });
  }
});

router.post(
  '/restore-upload',
  express.raw({ type: ['application/octet-stream', 'application/x-sqlite3'], limit: '100mb' }),
  async (req: AuthenticatedRequest, res) => {
    const buffer = req.body;
    if (!Buffer.isBuffer(buffer) || buffer.length < 4096) {
      res.status(400).json({ error: 'File backup SQLite tidak valid atau kosong.' });
      return;
    }

    const tempPath = path.join(
      os.tmpdir(),
      `kdmp_restore_${Date.now()}_${Math.random().toString(36).slice(2)}.sqlite`
    );

    try {
      fs.writeFileSync(tempPath, buffer);
      const originalName = String(req.get('x-backup-filename') || 'upload.sqlite')
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .slice(0, 80);
      const result = await restoreFromBackupFile(tempPath, originalName);

      logAudit({
        userId: req.user!.id,
        username: req.user!.username,
        action: 'BACKUP_RESTORED_UPLOAD',
        entityType: 'backup',
        entityId: originalName,
        description: `Memulihkan database dari file unggahan: ${originalName} (backup pengaman: ${result.safetyBackup})`,
        ipAddress: req.ip || null,
      });

      res.json({ result });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'File backup unggahan tidak valid.',
      });
    } finally {
      if (fs.existsSync(tempPath)) {
        try {
          fs.unlinkSync(tempPath);
        } catch {
          // Abaikan
        }
      }
    }
  }
);

router.delete('/:filename', (req: AuthenticatedRequest, res) => {
  try {
    const filename = String(req.params.filename);
    deleteBackup(filename);

    logAudit({
      userId: req.user!.id,
      username: req.user!.username,
      action: 'BACKUP_DELETED',
      entityType: 'backup',
      entityId: filename,
      description: `Menghapus file backup: ${filename}`,
      ipAddress: req.ip || null,
    });

    res.json({ success: true });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Gagal menghapus file backup.',
    });
  }
});

export default router;
