import {
  BarChart3,
  Boxes,
  DatabaseBackup,
  FileSpreadsheet,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Users,
  Wallet,
  X,
  ClipboardList,
} from 'lucide-react';
import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { UserRole } from '../../../shared/types/index.ts';
import { BrandMark } from '../components/BrandMark';
import { OfflineIndicator } from '../components/OfflineIndicator';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useAuth } from '../contexts/AuthContext';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
  phaseLabel?: string;
}

const SIDEBAR_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'Kasir', to: '/kasir', icon: ShoppingCart, phaseLabel: 'T5' },
  { label: 'Data Barang', to: '/barang', icon: Package, phaseLabel: 'T2' },
  { label: 'Kategori Barang', to: '/kategori', icon: FolderTree, adminOnly: true, phaseLabel: 'T2' },
  { label: 'Persediaan Stok', to: '/persediaan', icon: Boxes, adminOnly: true, phaseLabel: 'T3' },
  { label: 'Pembelian', to: '/pembelian', icon: ClipboardList, adminOnly: true, phaseLabel: 'T4' },
  { label: 'Supplier', to: '/supplier', icon: Truck, adminOnly: true, phaseLabel: 'T2' },
  { label: 'Keuangan', to: '/keuangan', icon: Wallet, adminOnly: true, phaseLabel: 'T6' },
  { label: 'Laporan', to: '/laporan', icon: BarChart3, adminOnly: true, phaseLabel: 'T7' },
  { label: 'Database Excel', to: '/excel', icon: FileSpreadsheet, adminOnly: true, phaseLabel: 'T7' },
  { label: 'Pengguna', to: '/pengguna', icon: Users, adminOnly: true },
  { label: 'Pengaturan', to: '/pengaturan', icon: Settings, adminOnly: true },
];

const UTILITY_ITEMS: NavItem[] = [
  { label: 'Backup & Restore', to: '/backup', icon: DatabaseBackup, adminOnly: true },
  { label: 'Log Aktivitas', to: '/aktivitas', icon: ShieldCheck, adminOnly: true },
];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/kasir': 'Kasir',
  '/barang': 'Data Barang',
  '/kategori': 'Kategori Barang',
  '/persediaan': 'Persediaan Stok',
  '/pembelian': 'Pembelian',
  '/supplier': 'Supplier',
  '/keuangan': 'Keuangan',
  '/laporan': 'Laporan',
  '/excel': 'Database Excel',
  '/pengguna': 'Pengguna',
  '/pengaturan': 'Pengaturan',
  '/backup': 'Backup & Restore',
  '/aktivitas': 'Log Aktivitas',
  '/ganti-password': 'Ganti Password',
};

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdmin = user?.role === UserRole.ADMIN;
  const navItems = SIDEBAR_ITEMS.filter((item) => !item.adminOnly || isAdmin);
  const utilityItems = UTILITY_ITEMS.filter((item) => !item.adminOnly || isAdmin);
  const pageTitle = ROUTE_TITLES[location.pathname] || 'KDMP Tukum Mart';

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center gap-3 border-b border-[#E4E7E4] px-5 shrink-0">
        <BrandMark size="sm" />
        <div className="min-w-0">
          <div className="truncate text-sm font-bold tracking-tight text-[#18221B]">
            KDMP Tukum Mart
          </div>
          <div className="truncate text-[11px] text-[#5C665E]">
            {isAdmin ? 'Panel Admin' : 'Meja Kasir'}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Tutup menu navigasi"
          className="ml-auto rounded-lg p-1.5 text-[#5C665E] hover:bg-[#F1F3F1] lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Menu Utama">
        <div className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#F0FDF4] font-semibold text-[#15803D]'
                      : 'font-medium text-[#3A443D] hover:bg-[#F4F6F4] hover:text-[#18221B]'
                  }`
                }
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.phaseLabel && (
                  <span className="text-[11px] font-normal text-[#8A948C] shrink-0">
                    {item.phaseLabel}
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>

        {utilityItems.length > 0 && (
          <div className="mt-6 border-t border-[#E4E7E4] pt-4">
            <div className="mb-2 px-3 text-xs font-medium text-[#707A72]">
              Pemeliharaan
            </div>
            <div className="space-y-0.5">
              {utilityItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#F0FDF4] font-semibold text-[#15803D]'
                          : 'font-medium text-[#3A443D] hover:bg-[#F4F6F4] hover:text-[#18221B]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      <div className="border-t border-[#E4E7E4] p-4 shrink-0">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-[#18221B]">
            {user?.fullName}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#5C665E]">
            <span className="truncate">{user?.username}</span>
            <span aria-hidden="true">·</span>
            <span>{isAdmin ? 'Admin' : 'Kasir'}</span>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              navigate('/ganti-password');
            }}
            className="flex-1 rounded-lg border border-[#E4E7E4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3A443D] transition-colors hover:bg-[#F4F6F4] whitespace-nowrap cursor-pointer"
          >
            Password
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E4E7E4] bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 transition-colors hover:border-red-200 hover:bg-red-50 whitespace-nowrap cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Keluar
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F8F7] text-[#18221B]">
      {/* Sidebar Desktop */}
      <aside className="hidden w-64 shrink-0 border-r border-[#E4E7E4] lg:fixed lg:inset-y-0 lg:left-0 lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Drawer Mobile / Tablet */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#18221B]/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] border-r border-[#E4E7E4] bg-white shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Area Konten Utama */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E4E7E4] bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              className="rounded-lg border border-[#E4E7E4] p-2 text-[#3A443D] hover:bg-[#F4F6F4] lg:hidden shrink-0 cursor-pointer"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <h1 className="truncate text-base font-semibold text-[#18221B] sm:text-lg">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <PWAInstallButton />
            <span className="hidden text-xs text-[#5C665E] sm:inline whitespace-nowrap">
              {isAdmin ? 'Administrator' : 'Kasir'} · WIB
            </span>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1280px]">
            <Outlet />
          </div>
        </main>
      </div>

      <OfflineIndicator />
    </div>
  );
};
