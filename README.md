# KDMP TUKUM MART

Sistem Kasir (POS), Persediaan, Pembelian, dan Manajemen Keuangan **Koperasi Desa Merah Putih Tukum** berbasis **Offline Progressive Web App (PWA)** dengan backend lokal **Node.js + Express** dan database **SQLite**.

## Status Pengembangan: Tahap 1 — Fondasi

Fitur yang sudah aktif pada Tahap 1:
- Struktur repository terpisah (`client/`, `server/`, `shared/`, `scripts/`).
- Backend Express.js dengan REST API terproteksi.
- Database SQLite lokal (`better-sqlite3`, mode **WAL**, **Foreign Keys**, indeks, dan migrasi otomatis).
- 16 tabel inti (`users`, `categories`, `units`, `products`, `suppliers`, `customers`, `purchases`, `purchase_items`, `sales`, `sale_items`, `stock_movements`, `stock_opnames`, `stock_opname_items`, `cash_transactions`, `settings`, `audit_logs`) ditambah `sessions` dan `schema_migrations`.
- Inisialisasi **Admin pertama** yang aman (satu kali melalui halaman `/setup` atau CLI `npm run init-admin`). Tidak ada pendaftaran publik.
- Autentikasi **Admin** dan **Kasir** dengan **bcrypt** (cost 12), sesi **HttpOnly cookie** (hash SHA-256 disimpan di SQLite), proteksi CSRF, pembatasan percobaan gagal, dan wajib ganti password pada login pertama Kasir.
- Kontrol hak akses berbasis peran (**RBAC**) di backend dan frontend.
- Manajemen pengguna (Admin), pengaturan toko & struk thermal (Admin), log aktivitas audit (Admin), dan backup/restore SQLite dengan validasi integritas otomatis.
- PWA lengkap (`manifest.webmanifest`, Service Worker Workbox, ikon 192/512/maskable/apple-touch, tombol **Pasang Aplikasi**, indikator offline server lokal, dan pondasi antrean **IndexedDB**).

> **Catatan Penting Operasional Offline:**
> Browser/PWA tidak dapat mengakses SQLite secara langsung. Agar transaksi tetap tersimpan ke database SQLite tanpa internet, **server lokal Express harus tetap berjalan** di komputer toko.

---

## Struktur Folder

```
kdmp-tukum-mart/
├── client/          # Frontend React 19 + TypeScript + Vite + Tailwind + PWA
├── server/          # Backend Express + SQLite + Migrations + API REST
├── shared/          # Tipe TypeScript bersama
├── scripts/         # Launcher Windows, inisialisasi Admin CLI, generator ikon PNG
├── data/            # Database SQLite & folder backups (dibuat otomatis saat jalan)
├── server.ts        # Entry point development
├── vite.config.ts   # Konfigurasi Vite & VitePWA
└── package.json
```

---

## Cara Menjalankan di Windows 10/11

### Persyaratan
1. Pasang **Node.js LTS** (v20 atau v22) dari [https://nodejs.org](https://nodejs.org).
2. Gunakan browser **Google Chrome** atau **Microsoft Edge** terbaru.

### Langkah 1 — Instalasi Awal
Jalankan file **`scripts\install-windows.bat`** (klik dua kali), atau melalui Command Prompt di folder proyek:

```bat
npm install
npm run build
```

Salin `.env.example` menjadi `.env` jika Anda ingin mengubah port atau lokasi database.

### Langkah 2 — Menjalankan Server Lokal
Jalankan **`scripts\start-windows.bat`** (klik dua kali), atau melalui terminal:

```bat
set NODE_ENV=production
npm start
```

Browser akan terbuka ke `http://localhost:3000`. Jangan tutup jendela server selama toko beroperasi.

### Langkah 3 — Membuat Akun Admin Pertama
Pilih salah satu metode aman berikut (keduanya otomatis terkunci setelah Admin pertama dibuat):

- **Melalui Browser:** Saat pertama kali membuka `http://localhost:3000`, Anda akan diarahkan otomatis ke halaman **Inisialisasi Admin Pertama** (`/setup`).
- **Melalui Terminal / CLI:**
  ```bat
  npm run init-admin
  ```

### Langkah 4 — Memasang sebagai Aplikasi Desktop (PWA)
1. Buka `http://localhost:3000` di Chrome atau Edge.
2. Klik tombol **Pasang Aplikasi** di pojok kanan atas aplikasi (atau ikon instal di address bar browser).
3. Aplikasi akan muncul sebagai jendela desktop mandiri seperti software kasir native.

### Membuat Akun Kasir
Masuk sebagai **Admin** → buka menu **Pengguna** → klik **Tambah Pengguna** → pilih peran **Kasir** dan berikan password sementara. Saat Kasir login pertama kali, sistem otomatis mewajibkan Kasir mengganti password tersebut.

---

## Mode Development

```bash
npm run dev       # Menjalankan Express + Vite middleware + SQLite pada port 3000
npm run lint      # Pengecekan TypeScript (tsc --noEmit)
npm run build     # Build production frontend (dist/) dan backend (server.js)
```

---

## Catatan Tahap Berikutnya
Modul **Data Barang, Kategori, Supplier** (Tahap 2), **Persediaan Stok** (Tahap 3), **Pembelian** (Tahap 4), **Kasir & Struk Thermal** (Tahap 5), **Keuangan** (Tahap 6), dan **Laporan & ExcelJS** (Tahap 7) telah disiapkan tabel SQLite dan rutenya, serta menunggu instruksi Anda untuk dikerjakan secara bertahap.
