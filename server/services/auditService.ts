import { getDb } from '../database/connection.ts';
import { nowWibIso } from '../utils/time.ts';

export interface LogAuditInput {
  userId?: number | null;
  username?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | number | null;
  description: string;
  ipAddress?: string | null;
}

export function logAudit(input: LogAuditInput): void {
  try {
    const db = getDb();
    db.prepare(`
      INSERT INTO audit_logs (
        user_id, username, action, entity_type, entity_id, description, ip_address, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      input.userId ?? null,
      input.username ?? null,
      input.action,
      input.entityType ?? null,
      input.entityId != null ? String(input.entityId) : null,
      input.description,
      input.ipAddress ?? null,
      nowWibIso()
    );
  } catch (err) {
    console.error('[AUDIT_LOG_ERROR]', err);
  }
}
