import type Database from 'better-sqlite3';
import { nowWibIso } from '../utils/time.ts';

const DEFAULT_UNITS = [
  { name: 'Pcs', symbol: 'pcs', isDecimalAllowed: 0 },
  { name: 'Dus', symbol: 'dus', isDecimalAllowed: 0 },
  { name: 'Box', symbol: 'box', isDecimalAllowed: 0 },
  { name: 'Kg', symbol: 'kg', isDecimalAllowed: 1 },
  { name: 'Gram', symbol: 'gr', isDecimalAllowed: 1 },
  { name: 'Liter', symbol: 'ltr', isDecimalAllowed: 1 },
  { name: 'Botol', symbol: 'btl', isDecimalAllowed: 0 },
  { name: 'Sak', symbol: 'sak', isDecimalAllowed: 0 },
  { name: 'Meter', symbol: 'm', isDecimalAllowed: 1 },
];

const DEFAULT_SETTINGS = [
  {
    key: 'store_name',
    value: 'KDMP TUKUM MART',
    description: 'Nama toko / unit usaha koperasi',
  },
  {
    key: 'store_tagline',
    value: 'Koperasi Desa Merah Putih Tukum',
    description: 'Nama lengkap koperasi / subjudul struk',
  },
  {
    key: 'store_address',
    value: 'Desa Tukum, Kec. Tekung, Kab. Lumajang, Jawa Timur',
    description: 'Alamat toko pada struk dan laporan',
  },
  {
    key: 'store_phone',
    value: '',
    description: 'Nomor telepon toko koperasi',
  },
  {
    key: 'receipt_paper_width',
    value: '58',
    description: 'Lebar kertas printer thermal (58 atau 80 mm)',
  },
  {
    key: 'receipt_header',
    value: 'Melayani Kebutuhan Pokok Anggota & Masyarakat',
    description: 'Teks tambahan di bagian atas struk',
  },
  {
    key: 'receipt_footer',
    value: 'Terima kasih atas kunjungan Anda di KDMP Tukum Mart.',
    description: 'Teks ucapan terima kasih di bagian bawah struk',
  },
  {
    key: 'currency_symbol',
    value: 'Rp',
    description: 'Simbol mata uang',
  },
  {
    key: 'timezone',
    value: 'Asia/Jakarta',
    description: 'Zona waktu operasional (WIB)',
  },
  {
    key: 'auto_backup_interval_minutes',
    value: String(Number(process.env.AUTO_BACKUP_INTERVAL_MINUTES) || 360),
    description: 'Interval backup otomatis database dalam menit (0 untuk nonaktif)',
  },
  {
    key: 'max_backup_files',
    value: '30',
    description: 'Jumlah maksimal file backup otomatis yang disimpan',
  },
];

// Seed hanya memasukkan referensi satuan standar dan pengaturan aplikasi awal.
// Tidak ada akun hardcoded dan tidak ada data demo penjualan/produk.
export function seedDefaults(db: Database.Database): void {
  const now = nowWibIso();

  const insertUnit = db.prepare(`
    INSERT OR IGNORE INTO units (name, symbol, is_decimal_allowed, is_default, created_at, updated_at)
    VALUES (?, ?, ?, 1, ?, ?)
  `);

  const insertSetting = db.prepare(`
    INSERT OR IGNORE INTO settings (key, value, description, updated_at)
    VALUES (?, ?, ?, ?)
  `);

  const seedTx = db.transaction(() => {
    for (const unit of DEFAULT_UNITS) {
      insertUnit.run(unit.name, unit.symbol, unit.isDecimalAllowed, now, now);
    }
    for (const setting of DEFAULT_SETTINGS) {
      insertSetting.run(setting.key, setting.value, setting.description, now);
    }
  });

  seedTx();
}
