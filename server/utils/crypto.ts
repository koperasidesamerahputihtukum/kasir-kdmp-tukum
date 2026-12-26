import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const BCRYPT_COST = 12;

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_COST);
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}

/** Generate cryptographically secure opaque session token (64 hex chars) */
export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/** Hash raw session token with SHA-256 before saving to SQLite */
export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
