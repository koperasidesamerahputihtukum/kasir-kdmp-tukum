import { ArrowLeft, KeyRound } from 'lucide-react';
import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { StatusFeedback } from '../components/StatusFeedback';
import { useAuth } from '../contexts/AuthContext';

export const ChangePasswordPage: React.FC = () => {
  const { user, loading, changePassword, logout } = useAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8F7] text-sm text-[#5C665E]">
        Memuat...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const forced = user.mustChangePassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      await changePassword({ currentPassword, newPassword, confirmPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      if (forced) {
        navigate('/', { replace: true });
      } else {
        setSuccess('Password berhasil diperbarui.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengganti password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F8F7] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#E4E7E4] bg-white p-8">
        <div className="flex items-center gap-3">
          <BrandMark size="sm" />
          <div className="text-sm font-bold text-[#18221B]">KDMP TUKUM MART</div>
        </div>

        <div className="mt-6 flex items-center gap-2.5">
          <KeyRound className="h-5 w-5 text-[#15803D]" aria-hidden="true" />
          <h1 className="text-xl font-semibold text-[#18221B]">
            {forced ? 'Wajib Ganti Password' : 'Ganti Password Akun'}
          </h1>
        </div>
        <p className="mt-2 text-sm text-[#5C665E]">
          {forced
            ? 'Demi keamanan operasional, Anda harus mengganti password sementara sebelum menggunakan aplikasi.'
            : `Ubah password untuk akun ${user.username}.`}
        </p>

        {error && (
          <div className="mt-5">
            <StatusFeedback type="error" message={error} />
          </div>
        )}
        {success && (
          <div className="mt-5">
            <StatusFeedback type="success" message={success} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="cp-current"
              className="block text-sm font-medium text-[#18221B]"
            >
              Password Saat Ini
            </label>
            <input
              id="cp-current"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] bg-white px-3.5 py-2.5 text-sm text-[#18221B] focus:border-[#15803D] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="cp-new"
              className="block text-sm font-medium text-[#18221B]"
            >
              Password Baru
            </label>
            <input
              id="cp-new"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] bg-white px-3.5 py-2.5 text-sm text-[#18221B] focus:border-[#15803D] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="cp-confirm"
              className="block text-sm font-medium text-[#18221B]"
            >
              Konfirmasi Password Baru
            </label>
            <input
              id="cp-confirm"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi password baru"
              className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] bg-white px-3.5 py-2.5 text-sm text-[#18221B] focus:border-[#15803D] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#166534] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Password Baru'}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-[#E4E7E4] pt-4 text-xs">
          {forced ? (
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/login', { replace: true });
              }}
              className="font-medium text-red-700 hover:underline cursor-pointer"
            >
              Keluar dari Akun
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 font-medium text-[#5C665E] hover:text-[#18221B] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Kembali ke Dashboard
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
