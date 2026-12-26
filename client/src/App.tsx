import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { UserRole } from '../../shared/types/index.ts';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AppLayout } from './layouts/AppLayout';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { BackupPage } from './pages/BackupPage';
import { CashierDashboardPage } from './pages/CashierDashboardPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';
import { FirstSetupPage } from './pages/FirstSetupPage';
import { LoginPage } from './pages/LoginPage';
import { SettingsPage } from './pages/SettingsPage';
import { UpcomingModulePage } from './pages/UpcomingModulePage';
import { UsersPage } from './pages/UsersPage';

const RoleDashboard: React.FC = () => {
  const { user } = useAuth();
  return user?.role === UserRole.ADMIN ? (
    <AdminDashboardPage />
  ) : (
    <CashierDashboardPage />
  );
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/setup" element={<FirstSetupPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/ganti-password" element={<ChangePasswordPage />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<RoleDashboard />} />

            <Route
              path="kasir"
              element={
                <UpcomingModulePage
                  title="Kasir & Penjualan"
                  phase="Dijadwalkan pada Tahap 5"
                  summary="Halaman transaksi cepat dengan dukungan USB barcode scanner, keranjang belanja, pembayaran tunai/kembalian otomatis, transaksi atomik SQLite, antrean offline IndexedDB, dan cetak struk thermal 58/80 mm."
                  plannedFeatures={[
                    'Scan barcode USB dan input manual',
                    'Keranjang belanja & diskon dengan izin Admin',
                    'Nomor transaksi otomatis KMP-YYYYMMDD-0001',
                    'Cetak dan cetak ulang struk thermal 58/80 mm',
                  ]}
                  databaseTables={['sales', 'sale_items', 'stock_movements', 'customers']}
                />
              }
            />

            <Route
              path="barang"
              element={
                <UpcomingModulePage
                  title="Data Barang"
                  phase="Dijadwalkan pada Tahap 2"
                  summary="Pengelolaan katalog produk lengkap termasuk SKU, barcode unik, kategori, satuan, harga beli terakhir, harga modal rata-rata, harga jual, serta stok minimum."
                  plannedFeatures={[
                    'Tambah, ubah, dan nonaktifkan barang',
                    'Pencarian nama barang dan filter kategori',
                    'Validasi barcode unik dan pilihan satuan standar/custom',
                    'Akses baca harga jual & stok untuk Kasir',
                  ]}
                  databaseTables={['products', 'categories', 'units']}
                />
              }
            />

            <Route
              path="kategori"
              element={
                <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                  <UpcomingModulePage
                    title="Kategori Barang"
                    phase="Dijadwalkan pada Tahap 2"
                    summary="Pengelompokan barang dagangan koperasi untuk memudahkan pencarian, pelaporan penjualan, dan filter persediaan."
                    plannedFeatures={[
                      'Tambah, ubah, dan nonaktifkan kategori',
                      'Kode kategori internal',
                      'Validasi penghapusan aman',
                    ]}
                    databaseTables={['categories', 'products']}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="persediaan"
              element={
                <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                  <UpcomingModulePage
                    title="Persediaan Stok"
                    phase="Dijadwalkan pada Tahap 3"
                    summary="Pencatatan penuh seluruh pergerakan stok dengan metode Moving Weighted Average, kartu stok per produk, peringatan stok minimum, dan stock opname."
                    plannedFeatures={[
                      'Stok awal, stok masuk, stok keluar, rusak & kedaluwarsa',
                      'Kartu stok per produk yang konsisten',
                      'Stock opname dan penyesuaian tercatat di stock_movements',
                    ]}
                    databaseTables={['stock_movements', 'stock_opnames', 'stock_opname_items']}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="pembelian"
              element={
                <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                  <UpcomingModulePage
                    title="Pembelian & Penerimaan Barang"
                    phase="Dijadwalkan pada Tahap 4"
                    summary="Pencatatan pembelian dari supplier dengan alur draft, konfirmasi penerimaan barang (otomatis menambah stok & menghitung ulang HPP rata-rata), serta retur pembelian."
                    plannedFeatures={[
                      'Draft pembelian dan nomor faktur supplier',
                      'Konfirmasi penerimaan barang atomik SQLite',
                      'Riwayat dan retur pembelian',
                    ]}
                    databaseTables={['purchases', 'purchase_items', 'stock_movements']}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="supplier"
              element={
                <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                  <UpcomingModulePage
                    title="Data Supplier"
                    phase="Dijadwalkan pada Tahap 2"
                    summary="Direktori pemasok koperasi termasuk nama kontak, telepon, alamat, dan riwayat pembelian terkait."
                    plannedFeatures={[
                      'Tambah dan ubah data supplier',
                      'Catatan kerja sama pemasok',
                      'Riwayat transaksi pembelian per supplier',
                    ]}
                    databaseTables={['suppliers', 'purchases']}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="keuangan"
              element={
                <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                  <UpcomingModulePage
                    title="Keuangan & Laba Rugi"
                    phase="Dijadwalkan pada Tahap 6"
                    summary="Pencatatan kas masuk, kas keluar, biaya operasional, pemisahan pembelian persediaan dari HPP barang terjual, serta perhitungan laba kotor dan laba bersih."
                    plannedFeatures={[
                      'Arus kas masuk dan keluar dengan referensi asal',
                      'Beban operasional koperasi',
                      'Perhitungan omzet, HPP, laba kotor, dan laba bersih',
                    ]}
                    databaseTables={['cash_transactions', 'sales', 'purchases']}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="laporan"
              element={
                <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                  <UpcomingModulePage
                    title="Laporan Operasional & Keuangan"
                    phase="Dijadwalkan pada Tahap 7"
                    summary="14 jenis laporan penjualan, kasir, produk terlaris/tidak terjual, kartu stok, pembelian, supplier, laba rugi, arus kas, serta barang rusak/kedaluwarsa."
                    plannedFeatures={[
                      'Filter tanggal dan pencarian laporan',
                      'Ekspor Excel (XLSX) dan cetak PDF',
                      'Grafik tren penjualan dan margin',
                    ]}
                    databaseTables={['sales', 'sale_items', 'stock_movements', 'cash_transactions']}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="excel"
              element={
                <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                  <UpcomingModulePage
                    title="Integrasi Microsoft Excel (ExcelJS)"
                    phase="Dijadwalkan pada Tahap 7"
                    summary="Import dan ekspor file DATABASE_KDMP_TUKUM.xlsx dengan 10 lembar kerja standar, dilengkapi preview dan validasi sebelum import."
                    plannedFeatures={[
                      'Import barang, stok awal, dan supplier dengan validasi',
                      'Ekspor seluruh data ke 10 sheet XLSX',
                      'Pencegahan duplikasi dan konfirmasi sebelum menimpa',
                    ]}
                    databaseTables={['products', 'categories', 'units', 'suppliers', 'sales', 'purchases']}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="pengguna"
              element={
                <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                  <UsersPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="pengaturan"
              element={
                <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="backup"
              element={
                <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                  <BackupPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="aktivitas"
              element={
                <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                  <AuditLogsPage />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
