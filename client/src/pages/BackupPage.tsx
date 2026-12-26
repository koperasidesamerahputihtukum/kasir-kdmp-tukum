import {
  AlertTriangle,
  DatabaseBackup,
  Download,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import type {
  BackupFileInfo,
  BackupRestoreResult,
} from '../../../shared/types/index.ts';
import { Modal } from '../components/Modal';
import { StatusFeedback } from '../components/StatusFeedback';
import { apiFetch } from '../services/api';
import { formatBytes, formatDateTimeWib } from '../utils/format';

export const BackupPage: React.FC = () => {
  const [backups, setBackups] = useState<BackupFileInfo[]>([]);
  const [dbSize, setDbSize] = useState(0);
  const [walMode, setWalMode] = useState(true);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [restoreTarget, setRestoreTarget] = useState<BackupFileInfo | null>(null);
  const [uploadTarget, setUploadTarget] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadBackups = useCallback(async () => {
    setError(null);
    try {
      const res = await apiFetch<{
        backups: BackupFileInfo[];
        database: { sizeBytes: number; walMode: boolean };
      }>('/api/backup');
      setBackups(res.backups);
      setDbSize(res.database.sizeBytes);
      setWalMode(res.database.walMode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat riwayat backup.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBackups();
  }, [loadBackups]);

  const handleCreateBackup = async () => {
    setError(null);
    setSuccess(null);
    setCreating(true);
    try {
      const res = await apiFetch<{ backup: BackupFileInfo }>('/api/backup', {
        method: 'POST',
      });
      setSuccess(`Backup berhasil dibuat: ${res.backup.filename}`);
      await loadBackups();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat backup.');
    } finally {
      setCreating(false);
    }
  };

  const handleValidate = async (filename: string) => {
    setError(null);
    setSuccess(null);
    try {
      const res = await apiFetch<{
        valid: boolean;
        integrityCheck: string;
        tableCounts: Record<string, number>;
      }>(`/api/backup/${encodeURIComponent(filename)}/validate`, {
        method: 'POST',
      });
      setSuccess(
        `Validasi ${filename} berhasil (${res.integrityCheck}) · Pengguna: ${res.tableCounts.users ?? 0}, Produk: ${res.tableCounts.products ?? 0}, Penjualan: ${res.tableCounts.sales ?? 0}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Validasi backup gagal.');
    }
  };

  const handleConfirmRestore = async () => {
    if (!restoreTarget) return;
    setError(null);
    setSuccess(null);
    setRestoring(true);
    try {
      const res = await apiFetch<{ result: BackupRestoreResult }>(
        '/api/backup/restore',
        {
          method: 'POST',
          body: { filename: restoreTarget.filename },
        }
      );
      setRestoreTarget(null);
      setSuccess(
        `Database berhasil dipulihkan dari ${res.result.restoredFrom}. Backup pengaman otomatis tersimpan: ${res.result.safetyBackup}.`
      );
      await loadBackups();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memulihkan database.');
    } finally {
      setRestoring(false);
    }
  };

  const handleConfirmUploadRestore = async () => {
    if (!uploadTarget) return;
    setError(null);
    setSuccess(null);
    setRestoring(true);
    try {
      const buffer = await uploadTarget.arrayBuffer();
      const res = await apiFetch<{ result: BackupRestoreResult }>(
        '/api/backup/restore-upload',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/octet-stream',
            'X-Backup-Filename': uploadTarget.name,
          },
          body: buffer,
        }
      );
      setUploadTarget(null);
      setSuccess(
        `Database berhasil dipulihkan dari file unggahan ${res.result.restoredFrom}. Backup pengaman otomatis: ${res.result.safetyBackup}.`
      );
      await loadBackups();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pemulihan file unggahan gagal.');
    } finally {
      setRestoring(false);
    }
  };

  const handleDelete = async (filename: string) => {
    setError(null);
    setSuccess(null);
    try {
      await apiFetch(`/api/backup/${encodeURIComponent(filename)}`, {
        method: 'DELETE',
      });
      setSuccess(`File backup ${filename} telah dihapus.`);
      await loadBackups();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus file backup.');
    }
  };

  const typeLabel = (type: BackupFileInfo['type']) => {
    switch (type) {
      case 'manual':
        return 'Manual';
      case 'auto':
        return 'Otomatis';
      case 'pre-restore':
        return 'Pengaman Restore';
      default:
        return 'Lainnya';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[#18221B]">
            Backup &amp; Restore Database
          </h2>
          <p className="mt-1 text-sm text-[#5C665E]">
            SQLite lokal ({formatBytes(dbSize)} · {walMode ? 'WAL Aktif' : 'Standar'}). Setiap restore divalidasi integritasnya lebih dulu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".sqlite,.db"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) setUploadTarget(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DCD5] bg-white px-3.5 py-2 text-sm font-medium text-[#18221B] hover:border-[#15803D] hover:text-[#15803D] whitespace-nowrap cursor-pointer"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Unggah &amp; Restore
          </button>
          <button
            type="button"
            onClick={handleCreateBackup}
            disabled={creating}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            <DatabaseBackup className="h-4 w-4" aria-hidden="true" />
            {creating ? 'Membuat Backup...' : 'Buat Backup Sekarang'}
          </button>
        </div>
      </div>

      {error && (
        <StatusFeedback type="error" message={error} onDismiss={() => setError(null)} />
      )}
      {success && (
        <StatusFeedback
          type="success"
          message={success}
          onDismiss={() => setSuccess(null)}
        />
      )}

      <div className="rounded-xl border border-[#E4E7E4] bg-white">
        {loading ? (
          <div className="p-6 text-sm text-[#5C665E]">Memuat riwayat backup...</div>
        ) : backups.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5C665E]">
            Belum ada file backup. Klik &ldquo;Buat Backup Sekarang&rdquo; untuk
            menyimpan salinan aman pertama dari database SQLite.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E4E7E4] bg-[#FAFBFA] text-left text-xs font-medium text-[#5C665E]">
                  <th className="px-5 py-3">Nama File</th>
                  <th className="px-4 py-3">Jenis</th>
                  <th className="px-4 py-3">Waktu Dibuat</th>
                  <th className="px-4 py-3 text-right">Ukuran</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1EE]">
                {backups.map((b) => (
                  <tr key={b.filename} className="hover:bg-[#FAFBFA]">
                    <td className="px-5 py-3 font-mono text-xs text-[#18221B]">
                      {b.filename}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#3A443D]">
                      {typeLabel(b.type)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#5C665E] tabular-nums">
                      {formatDateTimeWib(b.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#3A443D] tabular-nums">
                      {formatBytes(b.sizeBytes)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleValidate(b.filename)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E4E7E4] bg-white px-2.5 py-1 text-xs font-medium text-[#3A443D] hover:bg-[#F4F6F4] cursor-pointer"
                        >
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                          Validasi
                        </button>
                        <a
                          href={`/api/backup/${encodeURIComponent(b.filename)}/download`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E4E7E4] bg-white px-2.5 py-1 text-xs font-medium text-[#3A443D] hover:bg-[#F4F6F4]"
                        >
                          <Download className="h-3 w-3" aria-hidden="true" />
                          Unduh
                        </a>
                        <button
                          type="button"
                          onClick={() => setRestoreTarget(b)}
                          className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          Restore
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(b.filename)}
                          aria-label={`Hapus ${b.filename}`}
                          className="inline-flex items-center rounded-md border border-[#E4E7E4] bg-white p-1.5 text-red-700 hover:border-red-200 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Konfirmasi Restore */}
      <Modal
        open={!!restoreTarget}
        onClose={() => !restoring && setRestoreTarget(null)}
        title="Konfirmasi Pemulihan Database"
        description="Tindakan ini akan mengganti database SQLite aktif dengan file backup yang dipilih."
      >
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <div>
            Sistem akan memvalidasi integritas file{' '}
            <strong className="font-mono">{restoreTarget?.filename}</strong>{' '}
            terlebih dahulu dan membuat <strong>backup pengaman</strong> dari
            database saat ini sebelum pemulihan dijalankan.
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={restoring}
            onClick={() => setRestoreTarget(null)}
            className="rounded-lg border border-[#D4DCD5] px-4 py-2 text-sm font-medium text-[#3A443D] hover:bg-[#F4F6F4] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={restoring}
            onClick={handleConfirmRestore}
            className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60 cursor-pointer"
          >
            {restoring ? 'Memvalidasi & Memulihkan...' : 'Ya, Pulihkan Database'}
          </button>
        </div>
      </Modal>

      {/* Modal Konfirmasi Restore dari Upload */}
      <Modal
        open={!!uploadTarget}
        onClose={() => !restoring && setUploadTarget(null)}
        title="Pulihkan dari File Unggahan"
        description="File SQLite akan diperiksa strukturnya sebelum mengganti database aktif."
      >
        <p className="text-sm text-[#3A443D]">
          File terpilih:{' '}
          <strong className="font-mono text-xs">{uploadTarget?.name}</strong> (
          {formatBytes(uploadTarget?.size ?? 0)}).
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={restoring}
            onClick={() => setUploadTarget(null)}
            className="rounded-lg border border-[#D4DCD5] px-4 py-2 text-sm font-medium text-[#3A443D] hover:bg-[#F4F6F4] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={restoring}
            onClick={handleConfirmUploadRestore}
            className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60 cursor-pointer"
          >
            {restoring ? 'Memvalidasi & Memulihkan...' : 'Validasi & Pulihkan'}
          </button>
        </div>
      </Modal>
    </div>
  );
};
