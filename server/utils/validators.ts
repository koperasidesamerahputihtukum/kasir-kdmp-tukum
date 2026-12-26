import { z } from 'zod';
import { UserRole } from '../../shared/types/index.ts';

const usernameSchema = z
  .string()
  .trim()
  .min(3, 'Username minimal 3 karakter.')
  .max(40, 'Username maksimal 40 karakter.')
  .regex(/^[a-zA-Z0-9._-]+$/, 'Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.');

const passwordSchema = z
  .string()
  .min(8, 'Password minimal 8 karakter.')
  .max(128, 'Password maksimal 128 karakter.');

export const setupAdminSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter.').max(100),
    username: usernameSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Konfirmasi password tidak cocok.',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username wajib diisi.').max(60),
  password: z.string().min(1, 'Password wajib diisi.').max(128),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Password saat ini wajib diisi.'),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Konfirmasi password baru tidak cocok.',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'Password baru tidak boleh sama dengan password saat ini.',
    path: ['newPassword'],
  });

export const createUserSchema = z.object({
  username: usernameSchema,
  fullName: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter.').max(100),
  role: z.nativeEnum(UserRole, { message: 'Peran pengguna tidak valid.' }),
  password: passwordSchema,
  isActive: z.boolean().optional().default(true),
  mustChangePassword: z.boolean().optional(),
});

export const updateUserSchema = z.object({
  fullName: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter.').max(100).optional(),
  role: z.nativeEnum(UserRole).optional(),
  isActive: z.boolean().optional(),
});

export const resetPasswordSchema = z.object({
  newPassword: passwordSchema,
  mustChangePassword: z.boolean().optional().default(true),
});

export const updateSettingsSchema = z.object({
  store_name: z.string().trim().min(2, 'Nama toko wajib diisi.').max(80).optional(),
  store_tagline: z.string().trim().max(120).optional(),
  store_address: z.string().trim().max(240).optional(),
  store_phone: z.string().trim().max(40).optional(),
  receipt_paper_width: z.enum(['58', '80']).optional(),
  receipt_header: z.string().trim().max(180).optional(),
  receipt_footer: z.string().trim().max(240).optional(),
  auto_backup_interval_minutes: z
    .string()
    .regex(/^\d+$/, 'Interval backup harus berupa angka menit.')
    .refine((v) => Number(v) === 0 || (Number(v) >= 15 && Number(v) <= 10080), {
      message: 'Interval harus 0 (nonaktif) atau antara 15 sampai 10080 menit.',
    })
    .optional(),
  max_backup_files: z
    .string()
    .regex(/^\d+$/, 'Maksimal file backup harus berupa angka.')
    .refine((v) => Number(v) >= 5 && Number(v) <= 200, {
      message: 'Maksimal file backup antara 5 sampai 200.',
    })
    .optional(),
});
