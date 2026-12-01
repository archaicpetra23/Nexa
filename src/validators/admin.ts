import { z } from 'zod'
import { ALL_USER_ROLES } from '@/types'

export const adminUserSearchSchema = z.object({
  search: z.string().trim().max(100).optional().default(''),
  role: z.string().trim().max(50).optional().default(''),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
})

export const adminUserCreateSchema = z.object({
  nama: z.string().trim().min(1, 'Nama wajib diisi').max(100),
  username: z
    .string()
    .trim()
    .min(3, 'Username minimal 3 karakter')
    .max(50, 'Username maksimal 50 karakter')
    .regex(/^[a-zA-Z0-9._-]+$/, 'Username hanya boleh berisi huruf, angka, titik, garis bawah, atau strip'),
  password: z.string().min(8, 'Password minimal 8 karakter').max(200),
  profesi: z.string().trim().min(1, 'Profesi wajib diisi').max(50),
  spesialisasi: z.string().trim().max(50).optional().nullable(),
  no_str: z.string().trim().max(30).optional().nullable(),
  id_role: z.coerce.number().int().positive('Role wajib dipilih'),
  id_unit: z.coerce.number().int().positive('Unit wajib dipilih'),
})

export type AdminUserCreateInput = z.infer<typeof adminUserCreateSchema>

export const adminUserUpdateSchema = z.object({
  nama: z.string().trim().min(1).max(100).optional(),
  profesi: z.string().trim().min(1).max(50).optional(),
  spesialisasi: z.string().trim().max(50).optional().nullable(),
  no_str: z.string().trim().max(30).optional().nullable(),
  id_role: z.coerce.number().int().positive().optional(),
  id_unit: z.coerce.number().int().positive().optional(),
})

export type AdminUserUpdateInput = z.infer<typeof adminUserUpdateSchema>

export const adminPasswordResetSchema = z.object({
  password: z.string().min(8, 'Password minimal 8 karakter').max(200),
})

export const adminUnitSchema = z.object({
  nama_unit: z.string().trim().min(1, 'Nama unit wajib diisi').max(50),
})

export const adminRoleSchema = z.object({
  nama_role: z.enum(ALL_USER_ROLES, {
    invalid_type_error: 'Nama role tidak dikenal',
  }),
})

export const auditLogSearchSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})
