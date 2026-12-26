export enum UserRole {
  ADMIN = 'ADMIN',
  CASHIER = 'CASHIER',
}

export interface SafeUser {
  id: number;
  username: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthStatusResponse {
  needsAdminSetup: boolean;
  authenticated: boolean;
  user: SafeUser | null;
  serverTimeWib: string;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface SetupAdminPayload {
  fullName: string;
  username: string;
  password: string;
  confirmPassword: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface CreateUserPayload {
  username: string;
  fullName: string;
  role: UserRole;
  password: string;
  isActive?: boolean;
  mustChangePassword?: boolean;
}

export interface UpdateUserPayload {
  fullName?: string;
  role?: UserRole;
  isActive?: boolean;
}

export interface ResetPasswordPayload {
  newPassword: string;
  mustChangePassword?: boolean;
}

export interface AppSettings {
  store_name: string;
  store_tagline: string;
  store_address: string;
  store_phone: string;
  receipt_paper_width: '58' | '80';
  receipt_header: string;
  receipt_footer: string;
  currency_symbol: string;
  timezone: string;
  auto_backup_interval_minutes: string;
  max_backup_files: string;
}

export interface AdminDashboardData {
  dateWib: string;
  metrics: {
    todayRevenue: number;
    todayTransactions: number;
    totalProducts: number;
    lowStockCount: number;
    inventoryValue: number;
    todayPurchases: number;
    todayGrossProfit: number;
  };
  salesChart: Array<{
    date: string;
    label: string;
    revenue: number;
    transactions: number;
  }>;
  topProducts: Array<{
    productId: number;
    productName: string;
    totalQty: number;
    totalRevenue: number;
  }>;
  recentActivities: AuditLogItem[];
  databaseInfo: {
    sizeBytes: number;
    walMode: boolean;
    totalUsers: number;
    totalBackups: number;
    lastBackupAt: string | null;
  };
}

export interface CashierDashboardData {
  dateWib: string;
  todayTransactions: number;
  todaySalesTotal: number;
  recentSales: Array<{
    id: number;
    invoiceNumber: string;
    saleDate: string;
    saleTime: string;
    totalAmount: number;
    paymentMethod: string;
    status: string;
  }>;
}

export interface AuditLogItem {
  id: number;
  userId: number | null;
  username: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  description: string;
  ipAddress: string | null;
  createdAt: string;
}

export interface BackupFileInfo {
  filename: string;
  sizeBytes: number;
  createdAt: string;
  type: 'manual' | 'auto' | 'pre-restore' | 'other';
}

export interface BackupRestoreResult {
  restoredFrom: string;
  safetyBackup: string;
  integrityCheck: string;
  tableCounts: Record<string, number>;
}

export interface ApiErrorResponse {
  error: string;
  code?: string;
  details?: Record<string, string[]>;
}
