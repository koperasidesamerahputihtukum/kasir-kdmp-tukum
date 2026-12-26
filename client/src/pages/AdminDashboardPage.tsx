import {
  ArrowRight,
  DatabaseBackup,
  Settings,
  Users,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AdminDashboardData } from '../../../shared/types/index.ts';
import { StatusFeedback } from '../components/StatusFeedback';
import { useAuth } from '../contexts/AuthContext';
import { apiFetch } from '../services/api';
import {
  formatBytes,
  formatDateTimeWib,
  formatDateWib,
  formatNumber,
  formatRupiah,
} from '../utils/format';

export const AdminDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<AdminDashboardData>('/api/dashboard/admin')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Gagal memuat ringkasan dashboard.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-14 animate-pulse rounded-xl bg-white border border-[#E4E7E4]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl border border-[#E4E7E4] bg-white"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-xl border border-[#E4E7E4] bg-white" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <StatusFeedback
        type="error"
        message={error || 'Data dashboard tidak tersedia.'}
      />
    );
  }

  const m = data.metrics;
  const hasSalesData = data.salesChart.some((p) => p.revenue > 0);

  return (
    <div className="space-y-6">
      {/* Header sambutan */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#18221B]">
            Selamat datang, {user?.fullName}
          </h2>
          <p className="mt-1 text-sm text-[#5C665E]">
            {formatDateWib(data.dateWib)} · Ringkasan operasional dari database SQLite lokal
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/pengguna"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DCD5] bg-white px-3.5 py-2 text-sm font-medium text-[#18221B] hover:border-[#15803D] hover:text-[#15803D] whitespace-nowrap"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            Kelola Pengguna
          </Link>
          <Link
            to="/backup"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#166534] whitespace-nowrap"
          >
            <DatabaseBackup className="h-4 w-4" aria-hidden="true" />
            Backup Database
          </Link>
        </div>
      </div>

      {/* Ringkasan Metrik Utama */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E4E7E4] bg-white p-5">
          <div className="text-xs font-medium text-[#5C665E]">Omzet Hari Ini</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#18221B] tabular-nums">
            {formatRupiah(m.todayRevenue)}
          </div>
          <div className="mt-1 text-xs text-[#5C665E] tabular-nums">
            {formatNumber(m.todayTransactions)} transaksi selesai
          </div>
        </div>

        <div className="rounded-xl border border-[#E4E7E4] bg-white p-5">
          <div className="text-xs font-medium text-[#5C665E]">Estimasi Laba Kotor</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#15803D] tabular-nums">
            {formatRupiah(m.todayGrossProfit)}
          </div>
          <div className="mt-1 text-xs text-[#5C665E]">
            Omzet dikurangi HPP terjual
          </div>
        </div>

        <div className="rounded-xl border border-[#E4E7E4] bg-white p-5">
          <div className="text-xs font-medium text-[#5C665E]">Nilai Persediaan</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#18221B] tabular-nums">
            {formatRupiah(m.inventoryValue)}
          </div>
          <div className="mt-1 text-xs text-[#5C665E] tabular-nums">
            {formatNumber(m.totalProducts)} barang aktif
          </div>
        </div>

        <div className="rounded-xl border border-[#E4E7E4] bg-white p-5">
          <div className="text-xs font-medium text-[#5C665E]">Pembelian &amp; Stok</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#18221B] tabular-nums">
            {formatRupiah(m.todayPurchases)}
          </div>
          <div
            className={`mt-1 text-xs tabular-nums ${
              m.lowStockCount > 0 ? 'font-medium text-amber-700' : 'text-[#5C665E]'
            }`}
          >
            {formatNumber(m.lowStockCount)} barang stok menipis
          </div>
        </div>
      </div>

      {/* Grafik Penjualan 7 Hari + Ringkasan Database */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-[#E4E7E4] bg-white p-6 lg:col-span-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-[#18221B]">
                Grafik Penjualan 7 Hari Terakhir
              </h3>
              <p className="mt-0.5 text-xs text-[#5C665E]">
                Berdasarkan transaksi berstatus selesai di SQLite
              </p>
            </div>
          </div>

          <div className="mt-5 h-64 w-full">
            {hasSalesData ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.salesChart}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <CartesianGrid stroke="#EDF0ED" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#5C665E', fontSize: 12 }}
                    axisLine={{ stroke: '#E4E7E4' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#5C665E', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) =>
                      v >= 1000000
                        ? `${(v / 1000000).toFixed(1)}jt`
                        : v >= 1000
                          ? `${Math.round(v / 1000)}rb`
                          : String(v)
                    }
                  />
                  <Tooltip
                    formatter={(value) => [formatRupiah(Number(value ?? 0)), 'Omzet']}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E4E7E4',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#15803D"
                    strokeWidth={2}
                    fill="#DCFCE7"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-[#D4DCD5] bg-[#FAFBFA] px-4 text-center">
                <p className="text-sm font-medium text-[#18221B]">
                  Belum ada transaksi penjualan tercatat
                </p>
                <p className="mt-1 max-w-md text-xs text-[#5C665E]">
                  Grafik penjualan akan terisi otomatis setelah modul Master Data
                  (Tahap 2) dan Kasir (Tahap 5) diaktifkan serta transaksi pertama
                  disimpan.
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-xl border border-[#E4E7E4] bg-white p-6 lg:col-span-4">
          <div>
            <h3 className="text-base font-semibold text-[#18221B]">
              Kondisi Sistem Lokal
            </h3>
            <p className="mt-0.5 text-xs text-[#5C665E]">
              Pondasi Tahap 1 aktif dan terhubung
            </p>

            <dl className="mt-5 divide-y divide-[#EEF1EE] text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#5C665E]">Mode SQLite</dt>
                <dd className="font-mono text-xs font-medium text-[#15803D]">
                  {data.databaseInfo.walMode ? 'WAL Aktif' : 'Standar'}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#5C665E]">Ukuran Database</dt>
                <dd className="font-mono text-xs text-[#18221B] tabular-nums">
                  {formatBytes(data.databaseInfo.sizeBytes)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#5C665E]">Total Pengguna</dt>
                <dd className="font-mono text-xs text-[#18221B] tabular-nums">
                  {formatNumber(data.databaseInfo.totalUsers)} akun
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#5C665E]">File Backup</dt>
                <dd className="font-mono text-xs text-[#18221B] tabular-nums">
                  {formatNumber(data.databaseInfo.totalBackups)} file
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 py-2.5">
                <dt className="text-[#5C665E] shrink-0">Backup Terakhir</dt>
                <dd className="truncate text-right text-xs text-[#18221B]">
                  {data.databaseInfo.lastBackupAt
                    ? formatDateTimeWib(data.databaseInfo.lastBackupAt)
                    : 'Belum ada'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-5 border-t border-[#E4E7E4] pt-4">
            <Link
              to="/pengaturan"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15803D] hover:underline"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
              Konfigurasi Toko &amp; Struk
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>

      {/* Produk Terlaris & Aktivitas Terakhir */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-[#E4E7E4] bg-white p-6 lg:col-span-5">
          <h3 className="text-base font-semibold text-[#18221B]">Produk Terlaris</h3>
          <p className="mt-0.5 text-xs text-[#5C665E]">
            5 barang dengan jumlah terjual tertinggi
          </p>

          {data.topProducts.length === 0 ? (
            <div className="mt-5 rounded-lg border border-dashed border-[#D4DCD5] bg-[#FAFBFA] px-4 py-8 text-center text-xs text-[#5C665E]">
              Belum ada data penjualan produk.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#E4E7E4] text-left text-xs font-medium text-[#5C665E]">
                    <th className="py-2 pr-3">Barang</th>
                    <th className="py-2 px-2 text-right">Qty</th>
                    <th className="py-2 pl-2 text-right">Omzet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1EE]">
                  {data.topProducts.map((p) => (
                    <tr key={p.productId}>
                      <td className="py-2.5 pr-3 text-[#18221B]">{p.productName}</td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#3A443D]">
                        {formatNumber(p.totalQty)}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-[#18221B]">
                        {formatRupiah(p.totalRevenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[#E4E7E4] bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-[#18221B]">
                Aktivitas Terakhir
              </h3>
              <p className="mt-0.5 text-xs text-[#5C665E]">
                Catatan audit real-time dari SQLite
              </p>
            </div>
            <Link
              to="/aktivitas"
              className="text-xs font-medium text-[#15803D] hover:underline whitespace-nowrap"
            >
              Lihat Semua
            </Link>
          </div>

          {data.recentActivities.length === 0 ? (
            <div className="mt-5 rounded-lg border border-dashed border-[#D4DCD5] bg-[#FAFBFA] px-4 py-8 text-center text-xs text-[#5C665E]">
              Belum ada aktivitas tercatat.
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[#EEF1EE]">
              {data.recentActivities.map((act) => (
                <li
                  key={act.id}
                  className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm text-[#18221B]">
                      {act.description}
                    </div>
                    <div className="text-xs text-[#5C665E]">
                      {act.username || 'Sistem'}
                      <span aria-hidden="true"> · </span>
                      <span>{act.action}</span>
                    </div>
                  </div>
                  <div className="shrink-0 font-mono text-[11px] text-[#5C665E] tabular-nums">
                    {formatDateTimeWib(act.createdAt)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
