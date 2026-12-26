import { Router } from 'express';
import {
  type AdminDashboardData,
  type AuditLogItem,
  type CashierDashboardData,
  UserRole,
} from '../../shared/types/index.ts';
import { getDatabaseStats, getDb } from '../database/connection.ts';
import {
  type AuthenticatedRequest,
  requireAuth,
  requirePasswordChanged,
  requireRole,
} from '../middleware/auth.ts';
import { listBackups } from '../services/backupService.ts';
import { daysAgoWibDate, todayWibDate } from '../utils/time.ts';

const router = Router();

router.use(requireAuth, requirePasswordChanged);

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  const monthIdx = Number(parts[1]) - 1;
  return `${Number(parts[2])} ${months[monthIdx] ?? parts[1]}`;
}

router.get('/admin', requireRole(UserRole.ADMIN), (_req, res) => {
  const db = getDb();
  const today = todayWibDate();

  const salesToday = db
    .prepare(`
      SELECT
        COALESCE(SUM(total_amount), 0) as revenue,
        COUNT(*) as transactions,
        COALESCE(SUM(total_amount - total_cogs), 0) as gross_profit
      FROM sales
      WHERE sale_date = ? AND status = 'COMPLETED'
    `)
    .get(today) as { revenue: number; transactions: number; gross_profit: number };

  const productStats = db
    .prepare(`
      SELECT
        COUNT(*) as total_products,
        COALESCE(SUM(CASE WHEN stock_qty <= min_stock THEN 1 ELSE 0 END), 0) as low_stock_count,
        COALESCE(SUM(ROUND(stock_qty * average_cost)), 0) as inventory_value
      FROM products
      WHERE is_active = 1
    `)
    .get() as {
    total_products: number;
    low_stock_count: number;
    inventory_value: number;
  };

  const purchaseToday = db
    .prepare(`
      SELECT COALESCE(SUM(total_amount), 0) as total
      FROM purchases
      WHERE purchase_date = ? AND status = 'RECEIVED'
    `)
    .get(today) as { total: number };

  const startDate = daysAgoWibDate(6);
  const chartRows = db
    .prepare(`
      SELECT
        sale_date as date,
        COALESCE(SUM(total_amount), 0) as revenue,
        COUNT(*) as transactions
      FROM sales
      WHERE sale_date >= ? AND sale_date <= ? AND status = 'COMPLETED'
      GROUP BY sale_date
      ORDER BY sale_date ASC
    `)
    .all(startDate, today) as Array<{
    date: string;
    revenue: number;
    transactions: number;
  }>;

  const chartMap = new Map(chartRows.map((r) => [r.date, r]));
  const salesChart: AdminDashboardData['salesChart'] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = daysAgoWibDate(i);
    const existing = chartMap.get(d);
    salesChart.push({
      date: d,
      label: formatShortDate(d),
      revenue: existing?.revenue ?? 0,
      transactions: existing?.transactions ?? 0,
    });
  }

  const topProducts = db
    .prepare(`
      SELECT
        si.product_id as productId,
        si.product_name_snapshot as productName,
        SUM(si.qty) as totalQty,
        SUM(si.subtotal) as totalRevenue
      FROM sale_items si
      JOIN sales s ON s.id = si.sale_id
      WHERE s.status = 'COMPLETED'
      GROUP BY si.product_id, si.product_name_snapshot
      ORDER BY totalQty DESC
      LIMIT 5
    `)
    .all() as AdminDashboardData['topProducts'];

  const recentActivities = (
    db
      .prepare(`
        SELECT id, user_id, username, action, entity_type, entity_id,
               description, ip_address, created_at
        FROM audit_logs
        ORDER BY id DESC
        LIMIT 8
      `)
      .all() as Array<{
      id: number;
      user_id: number | null;
      username: string | null;
      action: string;
      entity_type: string | null;
      entity_id: string | null;
      description: string;
      ip_address: string | null;
      created_at: string;
    }>
  ).map(
    (r): AuditLogItem => ({
      id: r.id,
      userId: r.user_id,
      username: r.username,
      action: r.action,
      entityType: r.entity_type,
      entityId: r.entity_id,
      description: r.description,
      ipAddress: r.ip_address,
      createdAt: r.created_at,
    })
  );

  const userCount = db
    .prepare('SELECT COUNT(*) as total FROM users')
    .get() as { total: number };
  const backups = listBackups();
  const dbStats = getDatabaseStats();

  const payload: AdminDashboardData = {
    dateWib: today,
    metrics: {
      todayRevenue: salesToday.revenue,
      todayTransactions: salesToday.transactions,
      totalProducts: productStats.total_products,
      lowStockCount: productStats.low_stock_count,
      inventoryValue: productStats.inventory_value,
      todayPurchases: purchaseToday.total,
      todayGrossProfit: salesToday.gross_profit,
    },
    salesChart,
    topProducts,
    recentActivities,
    databaseInfo: {
      sizeBytes: dbStats.sizeBytes,
      walMode: dbStats.walMode,
      totalUsers: userCount.total,
      totalBackups: backups.length,
      lastBackupAt: backups[0]?.createdAt ?? null,
    },
  };

  res.json(payload);
});

router.get('/cashier', requireRole(UserRole.CASHIER, UserRole.ADMIN), (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const today = todayWibDate();
  const userId = req.user!.id;

  const summary = db
    .prepare(`
      SELECT
        COUNT(*) as transactions,
        COALESCE(SUM(total_amount), 0) as total_sales
      FROM sales
      WHERE cashier_id = ? AND sale_date = ? AND status = 'COMPLETED'
    `)
    .get(userId, today) as { transactions: number; total_sales: number };

  const recentSales = db
    .prepare(`
      SELECT
        id,
        invoice_number as invoiceNumber,
        sale_date as saleDate,
        sale_time as saleTime,
        total_amount as totalAmount,
        payment_method as paymentMethod,
        status
      FROM sales
      WHERE cashier_id = ?
      ORDER BY id DESC
      LIMIT 10
    `)
    .all(userId) as CashierDashboardData['recentSales'];

  const payload: CashierDashboardData = {
    dateWib: today,
    todayTransactions: summary.transactions,
    todaySalesTotal: summary.total_sales,
    recentSales,
  };

  res.json(payload);
});

export default router;
