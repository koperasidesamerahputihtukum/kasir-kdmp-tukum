import type { NextFunction, Request, Response } from 'express';
import { type SafeUser, UserRole } from '../../shared/types/index.ts';
import { getDb } from '../database/connection.ts';
import { generateSessionToken, hashSessionToken } from '../utils/crypto.ts';
import { nowWibIso } from '../utils/time.ts';

export const SESSION_COOKIE_NAME = 'kdmp_session';

export interface AuthenticatedRequest extends Request {
  user?: SafeUser;
  sessionTokenHash?: string;
}

interface SessionUserRow {
  id: number;
  username: string;
  full_name: string;
  role: UserRole;
  is_active: number;
  must_change_password: number;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
  expires_at: string;
  token_hash: string;
}

function getSessionTtlHours(): number {
  const parsed = Number(process.env.SESSION_TTL_HOURS);
  if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 168) {
    return parsed;
  }
  return 12;
}

export function isHttpsRequest(req: Request): boolean {
  const forwarded = req.get('x-forwarded-proto');
  if (forwarded) {
    return forwarded.split(',')[0].trim() === 'https';
  }
  return req.secure;
}

export function mapUserRow(row: {
  id: number;
  username: string;
  full_name: string;
  role: UserRole;
  is_active: number;
  must_change_password: number;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}): SafeUser {
  return {
    id: row.id,
    username: row.username,
    fullName: row.full_name,
    role: row.role,
    isActive: row.is_active === 1,
    mustChangePassword: row.must_change_password === 1,
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createSession(req: Request, res: Response, userId: number): string {
  const db = getDb();
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const ttlHours = getSessionTtlHours();
  const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000).toISOString();

  // Bersihkan sesi kedaluwarsa secara ringan
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());

  db.prepare(`
    INSERT INTO sessions (token_hash, user_id, expires_at, ip_address, user_agent, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    tokenHash,
    userId,
    expiresAt,
    req.ip || null,
    (req.get('user-agent') || '').slice(0, 240) || null,
    nowWibIso()
  );

  const https = isHttpsRequest(req);
  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: https,
    sameSite: https ? 'none' : 'lax',
    // Partitioned memungkinkan cookie bekerja aman di dalam iframe HTTPS preview sekaligus tetap HttpOnly
    ...(https ? { partitioned: true } : {}),
    path: '/',
    maxAge: ttlHours * 60 * 60 * 1000,
  });

  return expiresAt;
}

export function clearSession(req: Request, res: Response): void {
  const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof rawToken === 'string' && rawToken.length > 0) {
    const tokenHash = hashSessionToken(rawToken);
    getDb().prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
  }

  const https = isHttpsRequest(req);
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: https,
    sameSite: https ? 'none' : 'lax',
    ...(https ? { partitioned: true } : {}),
    path: '/',
  });
}

export function revokeAllUserSessions(userId: number): void {
  getDb().prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
}

export function getAuthenticatedUser(req: Request): {
  user: SafeUser;
  tokenHash: string;
} | null {
  const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof rawToken !== 'string' || rawToken.length < 16) {
    return null;
  }

  const tokenHash = hashSessionToken(rawToken);
  const db = getDb();
  const row = db
    .prepare(`
      SELECT
        u.id, u.username, u.full_name, u.role, u.is_active,
        u.must_change_password, u.last_login_at, u.created_at, u.updated_at,
        s.expires_at, s.token_hash
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?
    `)
    .get(tokenHash) as SessionUserRow | undefined;

  if (!row) {
    return null;
  }

  if (Date.parse(row.expires_at) <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  if (row.is_active !== 1) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  return {
    user: mapUserRow(row),
    tokenHash: row.token_hash,
  };
}

/** Verifikasi CSRF dasar pada permintaan mutasi berbasis cookie */
export function verifyCsrfProtection(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }

  // Izinkan custom header anti-CSRF dari frontend resmi
  if (req.get('x-requested-with') === 'KDMP-Mart') {
    next();
    return;
  }

  // Atau cocokkan Origin dengan Host / X-Forwarded-Host
  const origin = req.get('origin');
  const expectedHost = (req.get('x-forwarded-host') || req.get('host') || '')
    .split(',')[0]
    .trim();

  if (origin && expectedHost) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === expectedHost) {
        next();
        return;
      }
    } catch {
      // Lanjut ke penolakan
    }
  }

  res.status(403).json({
    error: 'Permintaan ditolak karena validasi keamanan asal permintaan gagal.',
    code: 'CSRF_CHECK_FAILED',
  });
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const session = getAuthenticatedUser(req);
  if (!session) {
    res.status(401).json({
      error: 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.',
      code: 'UNAUTHENTICATED',
    });
    return;
  }

  req.user = session.user;
  req.sessionTokenHash = session.tokenHash;
  next();
}

export function requirePasswordChanged(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (req.user?.mustChangePassword) {
    res.status(403).json({
      error: 'Anda wajib mengganti password sebelum menggunakan sistem.',
      code: 'PASSWORD_CHANGE_REQUIRED',
    });
    return;
  }
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        error: 'Autentikasi diperlukan.',
        code: 'UNAUTHENTICATED',
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: 'Anda tidak memiliki hak akses untuk tindakan ini.',
        code: 'FORBIDDEN',
      });
      return;
    }

    next();
  };
}
