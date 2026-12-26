import { Search } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import type { AuditLogItem } from '../../../shared/types/index.ts';
import { StatusFeedback } from '../components/StatusFeedback';
import { apiFetch } from '../services/api';
import { formatDateTimeWib } from '../utils/format';

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async (query: string) => {
    setError(null);
    setLoading(true);
    try {
      const qs = new URLSearchParams({ limit: '100' });
      if (query.trim()) qs.set('search', query.trim());
      const res = await apiFetch<{ logs: AuditLogItem[] }>(`/api/audit?${qs.toString()}`);
      setLogs(res.logs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat log aktivitas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs('');
  }, [loadLogs]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadLogs(search);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[#18221B]">Log Aktivitas</h2>
          <p className="mt-1 text-sm text-[#5C665E]">
            Catatan jejak audit login, perubahan pengguna, pengaturan, dan backup database.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#707A72]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari aktivitas / username..."
              className="w-60 rounded-lg border border-[#D4DCD5] bg-white py-2 pl-9 pr-3 text-sm focus:border-[#15803D] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg border border-[#D4DCD5] bg-white px-3.5 py-2 text-sm font-medium text-[#18221B] hover:border-[#15803D] hover:text-[#15803D] cursor-pointer"
          >
            Cari
          </button>
        </form>
      </div>

      {error && <StatusFeedback type="error" message={error} />}

      <div className="rounded-xl border border-[#E4E7E4] bg-white">
        {loading ? (
          <div className="p-6 text-sm text-[#5C665E]">Memuat log aktivitas...</div>
        ) : logs.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5C665E]">
            Tidak ada log aktivitas yang cocok.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E4E7E4] bg-[#FAFBFA] text-left text-xs font-medium text-[#5C665E]">
                  <th className="px-5 py-3">Waktu (WIB)</th>
                  <th className="px-4 py-3">Pengguna</th>
                  <th className="px-4 py-3">Aksi</th>
                  <th className="px-5 py-3">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1EE]">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAFBFA]">
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-[#5C665E] tabular-nums">
                      {formatDateTimeWib(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#18221B]">
                      {log.username || 'sistem'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#3A443D]">
                      {log.action}
                    </td>
                    <td className="px-5 py-3 text-sm text-[#18221B]">
                      {log.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
