import React, { useEffect, useState } from 'react';
import type { AppSettings } from '../../../shared/types/index.ts';
import { StatusFeedback } from '../components/StatusFeedback';
import { apiFetch } from '../services/api';

export const SettingsPage: React.FC = () => {
  const [form, setForm] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<{ settings: AppSettings }>('/api/settings')
      .then((res) => {
        if (active) setForm(res.settings);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat pengaturan.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setError(null);
    setSuccess(null);
    setSaving(true);

    try {
      const res = await apiFetch<{ settings: AppSettings }>('/api/settings', {
        method: 'PUT',
        body: {
          store_name: form.store_name,
          store_tagline: form.store_tagline,
          store_address: form.store_address,
          store_phone: form.store_phone,
          receipt_paper_width: form.receipt_paper_width,
          receipt_header: form.receipt_header,
          receipt_footer: form.receipt_footer,
          auto_backup_interval_minutes: form.auto_backup_interval_minutes,
          max_backup_files: form.max_backup_files,
        },
      });
      setForm(res.settings);
      setSuccess('Pengaturan aplikasi berhasil disimpan ke database SQLite.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-[#E4E7E4] bg-white p-6 text-sm text-[#5C665E]">
        Memuat pengaturan...
      </div>
    );
  }

  if (!form) {
    return <StatusFeedback type="error" message={error || 'Pengaturan tidak tersedia.'} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#18221B]">
          Pengaturan Aplikasi
        </h2>
        <p className="mt-1 text-sm text-[#5C665E]">
          Identitas koperasi, format struk printer thermal, dan jadwal backup otomatis.
        </p>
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

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="rounded-xl border border-[#E4E7E4] bg-white p-6">
          <h3 className="text-base font-semibold text-[#18221B]">
            Identitas Koperasi &amp; Toko
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-[#18221B]">
                Nama Toko
              </label>
              <input
                type="text"
                required
                value={form.store_name}
                onChange={(e) => setForm({ ...form, store_name: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#18221B]">
                Nama Koperasi
              </label>
              <input
                type="text"
                value={form.store_tagline}
                onChange={(e) => setForm({ ...form, store_tagline: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-[#18221B]">
                Alamat Lengkap
              </label>
              <textarea
                rows={2}
                value={form.store_address}
                onChange={(e) => setForm({ ...form, store_address: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#18221B]">
                Nomor Telepon Toko
              </label>
              <input
                type="text"
                value={form.store_phone}
                onChange={(e) => setForm({ ...form, store_phone: e.target.value })}
                placeholder="Contoh: 0812-xxxx-xxxx"
                className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#18221B]">
                Mata Uang &amp; Zona Waktu
              </label>
              <input
                type="text"
                disabled
                value={`IDR (${form.currency_symbol}) · ${form.timezone} (WIB)`}
                className="mt-1.5 w-full rounded-lg border border-[#E4E7E4] bg-[#F7F8F7] px-3 py-2 text-sm text-[#5C665E]"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[#E4E7E4] bg-white p-6">
          <h3 className="text-base font-semibold text-[#18221B]">
            Pengaturan Struk Thermal
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-[#18221B]">
                Lebar Kertas Printer
              </label>
              <select
                value={form.receipt_paper_width}
                onChange={(e) =>
                  setForm({
                    ...form,
                    receipt_paper_width: e.target.value === '80' ? '80' : '58',
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] bg-white px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              >
                <option value="58">Thermal 58 mm</option>
                <option value="80">Thermal 80 mm</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#18221B]">
                Header Struk
              </label>
              <input
                type="text"
                value={form.receipt_header}
                onChange={(e) => setForm({ ...form, receipt_header: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-[#18221B]">
                Footer Struk (Ucapan Terima Kasih)
              </label>
              <textarea
                rows={2}
                value={form.receipt_footer}
                onChange={(e) => setForm({ ...form, receipt_footer: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[#E4E7E4] bg-white p-6">
          <h3 className="text-base font-semibold text-[#18221B]">
            Backup Otomatis Database
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-[#18221B]">
                Interval Backup Otomatis (menit)
              </label>
              <input
                type="number"
                min={0}
                max={10080}
                value={form.auto_backup_interval_minutes}
                onChange={(e) =>
                  setForm({ ...form, auto_backup_interval_minutes: e.target.value })
                }
                className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] px-3 py-2 text-sm font-mono tabular-nums focus:border-[#15803D] focus:outline-none"
              />
              <p className="mt-1 text-xs text-[#5C665E]">
                Isi 0 untuk menonaktifkan, atau 15–10080 menit (360 = tiap 6 jam).
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#18221B]">
                Maksimal File Backup Otomatis Disimpan
              </label>
              <input
                type="number"
                min={5}
                max={200}
                value={form.max_backup_files}
                onChange={(e) =>
                  setForm({ ...form, max_backup_files: e.target.value })
                }
                className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] px-3 py-2 text-sm font-mono tabular-nums focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </div>
      </form>
    </div>
  );
};
