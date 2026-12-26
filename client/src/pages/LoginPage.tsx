import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { OfflineIndicator } from '../components/OfflineIndicator';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { StatusFeedback } from '../components/StatusFeedback';
import { useAuth } from '../contexts/AuthContext';

export const LoginPage: React.FC = () => {
  const { user, needsAdminSetup, loading, error: authError, login, refreshAuth } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8F7] text-sm text-[#5C665E]">
        Memeriksa sesi KDMP TUKUM MART...
      </div>
    );
  }

  if (needsAdminSetup) {
    return <Navigate to="/setup" replace />;
  }

  if (user) {
    return <Navigate to={user.mustChangePassword ? '/ganti-password' : '/'} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const signedInUser = await login({ username: username.trim(), password });
      if (signedInUser.mustChangePassword) {
        navigate('/ganti-password', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke sistem.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8F7]">
      <div className="flex items-center justify-end px-6 pt-5">
        <PWAInstallButton />
      </div>

      <div className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-[#E4E7E4] bg-white lg:grid-cols-12">
          {/* Panel Identitas Koperasi */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-[#15803D] p-8 text-white lg:col-span-5 lg:p-10">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 -right-16 h-64 w-64 opacity-10"
              viewBox="0 0 200 200"
              fill="none"
            >
              <polygon
                points="100,10 180,55 180,145 100,190 20,145 20,55"
                stroke="#FFFFFF"
                strokeWidth="8"
              />
              <polygon
                points="100,36 156,68 156,132 100,164 44,132 44,68"
                stroke="#FFFFFF"
                strokeWidth="4"
              />
            </svg>

            <div className="relative">
              <div className="flex items-center gap-3">
                <BrandMark size="md" inverted />
                <div>
                  <div className="text-base font-bold tracking-tight">
                    KDMP TUKUM MART
                  </div>
                  <div className="text-xs text-emerald-100">
                    Koperasi Desa Merah Putih Tukum
                  </div>
                </div>
              </div>

              <h1 className="mt-10 text-2xl font-bold leading-tight tracking-tight [text-wrap:balance]">
                Sistem Kasir &amp; Manajemen Persediaan Koperasi
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-emerald-50/90">
                Operasional penjualan eceran, grosir, pembelian supplier, stok,
                dan laporan keuangan dalam satu aplikasi lokal tanpa bergantung
                pada internet.
              </p>
            </div>

            <div className="relative mt-10 space-y-2 border-t border-white/20 pt-5 text-xs text-emerald-50/90">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Database SQLite lokal terproteksi</span>
              </div>
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Akses terbatas khusus Admin &amp; Kasir</span>
              </div>
            </div>
          </div>

          {/* Panel Form Login */}
          <div className="flex flex-col justify-center p-8 lg:col-span-7 lg:p-10">
            <h2 className="text-xl font-semibold text-[#18221B]">
              Masuk ke Sistem
            </h2>
            <p className="mt-1 text-sm text-[#5C665E]">
              Masukkan username dan password akun yang diberikan oleh Admin koperasi.
            </p>

            {authError && (
              <div className="mt-5 space-y-2">
                <StatusFeedback type="error" message={authError} />
                <button
                  type="button"
                  onClick={refreshAuth}
                  className="text-xs font-medium text-[#15803D] underline underline-offset-2 cursor-pointer"
                >
                  Coba hubungkan ulang ke server lokal
                </button>
              </div>
            )}

            {error && (
              <div className="mt-5">
                <StatusFeedback type="error" message={error} />
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-sm font-medium text-[#18221B]"
                >
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  required
                  autoFocus
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username"
                  className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] bg-white px-3.5 py-2.5 text-sm text-[#18221B] placeholder:text-[#8A948C] focus:border-[#15803D] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-[#18221B]"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full rounded-lg border border-[#D4DCD5] bg-white px-3.5 py-2.5 pr-11 text-sm text-[#18221B] placeholder:text-[#8A948C] focus:border-[#15803D] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#5C665E] hover:bg-[#F1F3F1] hover:text-[#18221B] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Memverifikasi...' : 'Masuk'}
                </button>
              </div>
            </form>

            <p className="mt-6 border-t border-[#E4E7E4] pt-4 text-xs leading-relaxed text-[#5C665E]">
              Tidak tersedia pendaftaran mandiri. Jika Anda kasir baru atau lupa
              password, silakan hubungi Administrator Koperasi Desa Merah Putih
              Tukum.
            </p>
          </div>
        </div>
      </div>

      <OfflineIndicator />
    </div>
  );
};
