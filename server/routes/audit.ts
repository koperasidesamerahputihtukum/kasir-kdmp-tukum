import { Router } from 'express';
import { type AuditLogItem, UserRole } from '../../shared/types/index.ts';
import { getDb } from '../database/connection.ts';
import {
  requireAuth,
  requirePasswordChanged,
  requireRole,
} from '../middleware/auth.ts';

const router = Router();

router.use(requireAuth, requirePasswordChanged, requireRole(UserRole.ADMIN));

router.get('/', (req, res) => {
  const limitRaw = Number(req.query.limit) || 50;
  const limit = Math.max(10, Math.min(200, limitRaw));
  const action = typeof req.query.action === 'string' ? req.query.action.trim() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const where: string[] = [];
  const params: unknown[] = [];

  if (action) {
    where.push('action = ?');
    params.push(action);
  }

  if (search) {
    where.push('(description LIKE ? OR COALESCE(username, \'\') LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

  const rows = getDb()
    .prepare(`
      SELECT id, user_id, username, action, entity_type, entity_id,
             description, ip_address, created_at
      FROM audit_logs
      ${whereSql}
      ORDER BY id DESC
      LIMIT ?
    `)
    .all(...params, limit) as Array<{
    id: number;
    user_id: number | null;
    username: string | null;
    action: string;
    entity_type: string | null;
    entity_id: string | null;
    description: string;
    ip_address: string | null;
    created_at: string;
  }>;

  const logs: AuditLogItem[] = rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    username: r.username,
    action: r.action,
    entityType: r.entity_type,
    entityId: r.entity_id,
    description: r.description,
    ipAddress: r.ip_address,
    createdAt: r.created_at,
  }));

  res.json({ logs });
});

export default router;
