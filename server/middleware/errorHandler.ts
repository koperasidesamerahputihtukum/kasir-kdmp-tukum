import type { NextFunction, Request, Response } from 'express';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('[SERVER_ERROR]', err);

  const message =
    err instanceof Error && err.message
      ? err.message
      : 'Terjadi kesalahan internal pada server lokal.';

  const statusCode =
    typeof (err as { status?: number })?.status === 'number'
      ? (err as { status: number }).status
      : 500;

  if (res.headersSent) {
    return;
  }

  res.status(statusCode).json({
    error: statusCode >= 500 ? 'Terjadi kesalahan pada server lokal.' : message,
    code: 'SERVER_ERROR',
  });
}
