import { Lock, ShieldCheck } from 'lucide-react';
import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { StatusFeedback } from '../components/StatusFeedback';
import { useAuth } from '../contexts/AuthContext';

export const FirstSetupPage: React.FC = () => {
  const { needsAdminSetup, user, loading, setupAdmin } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8F7] text-sm text-[#5C665E]">
        Memeriksa status database lokal...
      </div>
    );
  }

  if (!needsAdminSetup) {
    return <Navigate to={user ? '/' : '/login'} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await setupAdmin({
        fullName: fullName.trim(),
        username: username.trim(),
        password,
        confirmPassword,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal membuat akun Admin pertama.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F8F7] px-4 py-10">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-[#E4E7E4] bg-white lg:grid-cols-12">
        <div className="flex flex-col justify-between bg-[#15803D] p-8 text-white lg:col-span-5 lg:p-10">
          <div>
            <div className="flex items-center gap-3">
              <BrandMark size="md" inverted />
              <span className="text-base font-bold tracking-tight">
                KDMP TUKUM MART
              </span>
            </div>
            <h1 className="mt-10 text-2xl font-bold leading-tight tracking-tight [text-wrap:balance]">
              Inisialisasi Admin Pertama
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-emerald-50/90">
              Database lokal SQLite belum memiliki akun Admin. Langkah ini hanya
              berjalan satu kali dan akan mengunci diri secara otomatis setelah
              akun Admin pertama tersimpan.
            </p>
          </div>

          <div className="mt-10 space-y-2 border-t border-white/20 pt-5 text-xs text-emerald-50/90">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Password di-hash aman dengan bcrypt</span>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Tidak ada pendaftaran pengguna publik</span>
            </div>
          </div>
        </div>

        <div className="p-8 lg:col-span-7 lg:p-10">
          <h2 className="text-xl font-semibold text-[#18221B]">
            Buat Akun Administrator
          </h2>
          <p className="mt-1 text-sm text-[#5C665E]">
            Gunakan akun ini untuk mengelola barang, stok, laporan, dan membuat
            akun kasir.
          </p>

          {error && (
            <div className="mt-5">
              <StatusFeedback type="error" message={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="setup-fullname"
                className="block text-sm font-medium text-[#18221B]"
              >
                Nama Lengkap
              </label>
              <input
                id="setup-fullname"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Pengurus Koperasi"
                className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] bg-white px-3.5 py-2.5 text-sm text-[#18221B] placeholder:text-[#8A948C] focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="setup-username"
                className="block text-sm font-medium text-[#18221B]"
              >
                Username Admin
              </label>
              <input
                id="setup-username"
                type="text"
                required
                minLength={3}
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Contoh: admin"
                className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] bg-white px-3.5 py-2.5 text-sm text-[#18221B] placeholder:text-[#8A948C] focus:border-[#15803D] focus:outline-none"
              />
              <p className="mt-1 text-xs text-[#5C665E]">
                Minimal 3 karakter (huruf, angka, titik, garis bawah, atau tanda hubung).
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="setup-password"
                  className="block text-sm font-medium text-[#18221B]"
                >
                  Password
                </label>
                <input
                  id="setup-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] bg-white px-3.5 py-2.5 text-sm text-[#18221B] placeholder:text-[#8A948C] focus:border-[#15803D] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="setup-confirm"
                  className="block text-sm font-medium text-[#18221B]"
                >
                  Konfirmasi Password
                </label>
                <input
                  id="setup-confirm"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password"
                  className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] bg-white px-3.5 py-2.5 text-sm text-[#18221B] placeholder:text-[#8A948C] focus:border-[#15803D] focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Menyimpan Akun Admin...' : 'Simpan & Aktifkan Sistem'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
