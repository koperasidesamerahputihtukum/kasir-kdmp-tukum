import { Router } from 'express';
import { getDatabaseStats, getDb } from '../database/connection.ts';
import { nowWibIso } from '../utils/time.ts';

const router = Router();

router.get('/', (_req, res) => {
  try {
    const db = getDb();
    db.prepare('SELECT 1').get();
    const stats = getDatabaseStats();
    res.json({
      status: 'ok',
      service: 'KDMP TUKUM MART Local Server',
      database: 'connected',
      walMode: stats.walMode,
      serverTimeWib: nowWibIso(),
    });
  } catch {
    res.status(503).json({
      status: 'error',
      service: 'KDMP TUKUM MART Local Server',
      database: 'disconnected',
      serverTimeWib: nowWibIso(),
    });
  }
});

export default router;
