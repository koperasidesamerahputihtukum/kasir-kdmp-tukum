import cookieParser from 'cookie-parser';
import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { closeDb, getDb, getDbPath } from './database/connection.ts';
import { runMigrations } from './database/migrations/index.ts';
import { seedDefaults } from './database/seed.ts';
import { verifyCsrfProtection } from './middleware/auth.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import auditRouter from './routes/audit.ts';
import authRouter from './routes/auth.ts';
import backupRouter from './routes/backup.ts';
import dashboardRouter from './routes/dashboard.ts';
import healthRouter from './routes/health.ts';
import settingsRouter from './routes/settings.ts';
import usersRouter from './routes/users.ts';
import { scheduleAutoBackup, stopAutoBackup } from './services/backupService.ts';

async function bootstrap() {
  // 1. Inisialisasi SQLite, jalankan migrasi, dan masukkan referensi default
  const db = getDb();
  const applied = runMigrations(db);
  seedDefaults(db);

  if (applied.length > 0) {
    console.log(`[DB] Migrasi diterapkan: ${applied.join(', ')}`);
  }
  console.log(`[DB] SQLite aktif di: ${getDbPath()}`);

  // 2. Jadwalkan backup otomatis lokal
  scheduleAutoBackup();

  // 3. Setup Express server
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));

  // 4. API Routes dengan proteksi CSRF pada permintaan mutasi
  app.use('/api/health', healthRouter);
  app.use('/api', verifyCsrfProtection);
  app.use('/api/auth', authRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/settings', settingsRouter);
  app.use('/api/backup', backupRouter);
  app.use('/api/audit', auditRouter);

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.', code: 'NOT_FOUND' });
  });

  // 5. Frontend serving (Vite dev middleware atau static dist build)
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');
  const httpServer = (await import('http')).createServer(app);

  if (!isProd && fs.existsSync(path.resolve(process.cwd(), 'vite.config.ts'))) {
    const { createServer: createViteServer } = await import('vite');
    const enableHmr = process.env.ENABLE_HMR === 'true' && process.env.DISABLE_HMR !== 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: enableHmr ? { server: httpServer } : false,
        ws: enableHmr ? undefined : (false as const),
      },
      appType: 'spa',
    });

    if (!enableHmr) {
      // Pertahankan helper CSS/ES module dari @vite/client tanpa membuka WebSocket HMR
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const transformed = await vite.transformRequest('/@vite/client');
          if (!transformed) {
            next();
            return;
          }
          const patched = transformed.code
            .replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '/* HMR WebSocket disabled */'
            )
            .replace(
              'else throw new SendBeforeConnectError("send was called before connect");',
              'else return;'
            );
          res.setHeader('Content-Type', 'application/javascript');
          res.setHeader('Cache-Control', 'no-cache');
          res.send(patched);
        } catch (err) {
          next(err);
        }
      });
    }

    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.use(errorHandler);

  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || '0.0.0.0';

  const server = httpServer.listen(port, host, () => {
    console.log(`[KDMP] Server lokal berjalan di http://localhost:${port}`);
  });

  const shutdown = () => {
    stopAutoBackup();
    server.close(() => {
      closeDb();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('[FATAL] Gagal menjalankan server KDMP TUKUM MART:', err);
  process.exit(1);
});
