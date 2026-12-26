import { ShoppingCart } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { CashierDashboardData } from '../../../shared/types/index.ts';
import { StatusFeedback } from '../components/StatusFeedback';
import { useAuth } from '../contexts/AuthContext';
import { apiFetch } from '../services/api';
import { formatDateWib, formatNumber, formatRupiah } from '../utils/format';

export const CashierDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<CashierDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<CashierDashboardData>('/api/dashboard/cashier')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Gagal memuat ringkasan kasir.'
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
        <div className="h-28 animate-pulse rounded-xl border border-[#E4E7E4] bg-white" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-24 animate-pulse rounded-xl border border-[#E4E7E4] bg-white" />
          <div className="h-24 animate-pulse rounded-xl border border-[#E4E7E4] bg-white" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <StatusFeedback type="error" message={error || 'Data kasir tidak tersedia.'} />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-[#E4E7E4] bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#18221B]">
            Halo, {user?.fullName}
          </h2>
          <p className="mt-1 text-sm text-[#5C665E]">
            {formatDateWib(data.dateWib)} · Ringkasan transaksi pribadi Anda
          </p>
        </div>

        <Link
          to="/kasir"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap shrink-0"
        >
          <ShoppingCart className="h-4 w-4" aria-hidden="true" />
          Mulai Transaksi
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[#E4E7E4] bg-white p-5">
          <div className="text-xs font-medium text-[#5C665E]">
            Total Transaksi Hari Ini (Milik Anda)
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold text-[#18221B] tabular-nums">
            {formatNumber(data.todayTransactions)}
          </div>
        </div>

        <div className="rounded-xl border border-[#E4E7E4] bg-white p-5">
          <div className="text-xs font-medium text-[#5C665E]">
            Total Penjualan Hari Ini (Milik Anda)
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold text-[#15803D] tabular-nums">
            {formatRupiah(data.todaySalesTotal)}
          </div>
        </div>
      </div>

      <section className="rounded-xl border border-[#E4E7E4] bg-white p-6">
        <h3 className="text-base font-semibold text-[#18221B]">
          Riwayat Transaksi Terakhir Anda
        </h3>
        <p className="mt-0.5 text-xs text-[#5C665E]">
          Hanya menampilkan transaksi yang dilakukan oleh akun {user?.username}
        </p>

        {data.recentSales.length === 0 ? (
          <div className="mt-5 rounded-lg border border-dashed border-[#D4DCD5] bg-[#FAFBFA] px-4 py-10 text-center text-sm text-[#5C665E]">
            Belum ada transaksi yang tercatat hari ini. Modul Kasir penuh akan
            diaktifkan pada Tahap 5.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E4E7E4] text-left text-xs font-medium text-[#5C665E]">
                  <th className="py-2.5 pr-4">Nomor Transaksi</th>
                  <th className="py-2.5 px-3">Tanggal &amp; Waktu</th>
                  <th className="py-2.5 px-3">Metode</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 pl-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1EE]">
                {data.recentSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-[#FAFBFA]">
                    <td className="py-2.5 pr-4 font-mono text-xs font-medium text-[#18221B]">
                      {sale.invoiceNumber}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-[#5C665E] tabular-nums">
                      {sale.saleDate} · {sale.saleTime}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-[#3A443D]">
                      {sale.paymentMethod}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-[#15803D]">
                      {sale.status === 'COMPLETED' ? 'Selesai' : sale.status}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono text-xs font-semibold text-[#18221B] tabular-nums">
                      {formatRupiah(sale.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
