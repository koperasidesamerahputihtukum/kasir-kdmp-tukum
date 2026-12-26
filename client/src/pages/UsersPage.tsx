import { KeyRound, Plus, UserCheck, UserX } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { type SafeUser, UserRole } from '../../../shared/types/index.ts';
import { Modal } from '../components/Modal';
import { StatusFeedback } from '../components/StatusFeedback';
import { useAuth } from '../contexts/AuthContext';
import { apiFetch } from '../services/api';
import { formatDateTimeWib } from '../utils/format';

export const UsersPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<SafeUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Modal Tambah Pengguna
  const [createOpen, setCreateOpen] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newRole, setNewRole] = useState<UserRole>(UserRole.CASHIER);
  const [newPassword, setNewPassword] = useState('');
  const [newMustChange, setNewMustChange] = useState(true);
  const [saving, setSaving] = useState(false);

  // Modal Edit Pengguna
  const [editTarget, setEditTarget] = useState<SafeUser | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editRole, setEditRole] = useState<UserRole>(UserRole.CASHIER);

  // Modal Reset Password
  const [resetTarget, setResetTarget] = useState<SafeUser | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetMustChange, setResetMustChange] = useState(true);

  const loadUsers = useCallback(async () => {
    setError(null);
    try {
      const res = await apiFetch<{ users: SafeUser[] }>('/api/users');
      setUsers(res.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar pengguna.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);

    try {
      await apiFetch('/api/users', {
        method: 'POST',
        body: {
          fullName: newFullName.trim(),
          username: newUsername.trim(),
          role: newRole,
          password: newPassword,
          isActive: true,
          mustChangePassword: newMustChange,
        },
      });
      setCreateOpen(false);
      setNewFullName('');
      setNewUsername('');
      setNewPassword('');
      setNewRole(UserRole.CASHIER);
      setNewMustChange(true);
      setSuccess('Akun pengguna berhasil dibuat.');
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat akun pengguna.');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (target: SafeUser) => {
    setEditTarget(target);
    setEditFullName(target.fullName);
    setEditRole(target.role);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setError(null);
    setSuccess(null);
    setSaving(true);

    try {
      await apiFetch(`/api/users/${editTarget.id}`, {
        method: 'PATCH',
        body: { fullName: editFullName.trim(), role: editRole },
      });
      setEditTarget(null);
      setSuccess(`Data akun ${editTarget.username} berhasil diperbarui.`);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui akun.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (target: SafeUser) => {
    setError(null);
    setSuccess(null);
    try {
      await apiFetch(`/api/users/${target.id}`, {
        method: 'PATCH',
        body: { isActive: !target.isActive },
      });
      setSuccess(
        target.isActive
          ? `Akun ${target.username} telah dinonaktifkan.`
          : `Akun ${target.username} telah diaktifkan kembali.`
      );
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status akun.');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setError(null);
    setSuccess(null);
    setSaving(true);

    try {
      await apiFetch(`/api/users/${resetTarget.id}/reset-password`, {
        method: 'POST',
        body: { newPassword: resetPassword, mustChangePassword: resetMustChange },
      });
      setResetTarget(null);
      setResetPassword('');
      setResetMustChange(true);
      setSuccess(`Password akun ${resetTarget.username} berhasil direset.`);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mereset password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[#18221B]">
            Manajemen Pengguna
          </h2>
          <p className="mt-1 text-sm text-[#5C665E]">
            Akun Kasir dan Admin hanya dapat dibuat dan dikelola oleh Administrator.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-sm font-medium text-white hover:bg-[#166534] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Pengguna
        </button>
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
          <div className="p-6 text-sm text-[#5C665E]">Memuat daftar pengguna...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E4E7E4] bg-[#FAFBFA] text-left text-xs font-medium text-[#5C665E]">
                  <th className="px-5 py-3">Nama Lengkap</th>
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">Peran</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Login Terakhir</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1EE]">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id} className="hover:bg-[#FAFBFA]">
                      <td className="px-5 py-3 font-medium text-[#18221B]">
                        {u.fullName}
                        {isSelf && (
                          <span className="ml-2 text-xs font-normal text-[#5C665E]">
                            (Anda)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#3A443D]">
                        {u.username}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#3A443D]">
                        {u.role === UserRole.ADMIN ? 'Admin' : 'Kasir'}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span
                          className={
                            u.isActive ? 'font-medium text-[#15803D]' : 'font-medium text-red-700'
                          }
                        >
                          {u.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                        {u.mustChangePassword && (
                          <span className="text-amber-700"> · Wajib ganti password</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#5C665E] tabular-nums">
                        {formatDateTimeWib(u.lastLoginAt)}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(u)}
                            className="rounded-md border border-[#E4E7E4] bg-white px-2.5 py-1 text-xs font-medium text-[#3A443D] hover:bg-[#F4F6F4] cursor-pointer"
                          >
                            Ubah
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetTarget(u);
                              setResetPassword('');
                              setResetMustChange(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E4E7E4] bg-white px-2.5 py-1 text-xs font-medium text-[#3A443D] hover:bg-[#F4F6F4] cursor-pointer"
                          >
                            <KeyRound className="h-3 w-3" aria-hidden="true" />
                            Reset
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => handleToggleActive(u)}
                              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                                u.isActive
                                  ? 'border-red-200 bg-white text-red-700 hover:bg-red-50'
                                  : 'border-emerald-200 bg-white text-[#15803D] hover:bg-emerald-50'
                              }`}
                            >
                              {u.isActive ? (
                                <>
                                  <UserX className="h-3 w-3" aria-hidden="true" />
                                  Nonaktifkan
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3 w-3" aria-hidden="true" />
                                  Aktifkan
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Tambah Pengguna */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tambah Pengguna Baru"
        description="Buat akun Kasir atau Administrator tambahan untuk operasional toko."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#18221B]">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={newFullName}
              onChange={(e) => setNewFullName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-[#18221B]">
                Username
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="kasir1"
                className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#18221B]">
                Peran
              </label>
              <select
                value={newRole}
                onChange={(e) => {
                  const r = e.target.value as UserRole;
                  setNewRole(r);
                  setNewMustChange(r === UserRole.CASHIER);
                }}
                className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] bg-white px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              >
                <option value={UserRole.CASHIER}>Kasir</option>
                <option value={UserRole.ADMIN}>Admin</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#18221B]">
              Password Awal
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-[#3A443D]">
            <input
              type="checkbox"
              checked={newMustChange}
              onChange={(e) => setNewMustChange(e.target.checked)}
              className="h-4 w-4 accent-[#15803D]"
            />
            Wajibkan pengguna mengganti password saat login pertama
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg border border-[#D4DCD5] px-4 py-2 text-sm font-medium text-[#3A443D] hover:bg-[#F4F6F4] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#15803D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Akun'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Edit Pengguna */}
      <Modal
        open={!!editTarget}
        onClose={() => setEditTarget(null)}
        title={`Ubah Akun: ${editTarget?.username || ''}`}
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#18221B]">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={editFullName}
              onChange={(e) => setEditFullName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#18221B]">
              Peran
            </label>
            <select
              value={editRole}
              onChange={(e) => setEditRole(e.target.value as UserRole)}
              className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] bg-white px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
            >
              <option value={UserRole.CASHIER}>Kasir</option>
              <option value={UserRole.ADMIN}>Admin</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="rounded-lg border border-[#D4DCD5] px-4 py-2 text-sm font-medium text-[#3A443D] hover:bg-[#F4F6F4] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#15803D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Reset Password */}
      <Modal
        open={!!resetTarget}
        onClose={() => setResetTarget(null)}
        title={`Reset Password: ${resetTarget?.username || ''}`}
        description="Semua sesi aktif pengguna ini akan otomatis dikeluarkan."
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#18221B]">
              Password Sementara Baru
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              className="mt-1.5 w-full rounded-lg border border-[#D4DCD5] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-[#3A443D]">
            <input
              type="checkbox"
              checked={resetMustChange}
              onChange={(e) => setResetMustChange(e.target.checked)}
              className="h-4 w-4 accent-[#15803D]"
            />
            Wajibkan ganti password saat login berikutnya
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setResetTarget(null)}
              className="rounded-lg border border-[#D4DCD5] px-4 py-2 text-sm font-medium text-[#3A443D] hover:bg-[#F4F6F4] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#15803D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Mereset...' : 'Reset Password'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
