import { z } from 'zod'
import { ALL_KLAIM_STATUS, KLAIM_STATUS } from '@/types'

export const klaimSearchSchema = z.object({
  status: z.enum(['all', ...ALL_KLAIM_STATUS]).default('all'),
  tanggal_mulai: z
    .string()
    .trim()
    .refine((value) => value === '' || !Number.isNaN(Date.parse(value)), 'Tanggal mulai tidak valid')
    .optional(),
  tanggal_selesai: z
    .string()
    .trim()
    .refine((value) => value === '' || !Number.isNaN(Date.parse(value)), 'Tanggal selesai tidak valid')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
})

export type KlaimSearchInput = z.infer<typeof klaimSearchSchema>

export const klaimCreateSchema = z.object({
  id_rekam: z.coerce.number().int().positive('Rekam medis wajib dipilih'),
  kode_cbgs: z
    .string({ required_error: 'Kode INA-CBGs wajib diisi' })
    .trim()
    .min(1, 'Kode INA-CBGs wajib diisi')
    .max(15),
})

export type KlaimCreateInput = z.infer<typeof klaimCreateSchema>

export const klaimStatusSchema = z
  .object({
    status_klaim: z.enum(ALL_KLAIM_STATUS, {
      required_error: 'Status klaim wajib dipilih',
      invalid_type_error: 'Status klaim tidak dikenal',
    }),
    alasan_pending_tolak: z.string().trim().max(2000).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (
      (data.status_klaim === KLAIM_STATUS.PENDING || data.status_klaim === KLAIM_STATUS.DITOLAK) &&
      (!data.alasan_pending_tolak || data.alasan_pending_tolak.length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['alasan_pending_tolak'],
        message: 'Alasan wajib diisi minimal 5 karakter untuk status pending atau ditolak',
      })
    }
  })

export type KlaimStatusInput = z.infer<typeof klaimStatusSchema>

export const klaimExportSchema = z.object({
  format: z.enum(['csv', 'json']).default('csv'),
  status: z.enum(['all', ...ALL_KLAIM_STATUS]).default(KLAIM_STATUS.DISETUJUI),
  tanggal_mulai: z.string().trim().optional(),
  tanggal_selesai: z.string().trim().optional(),
})
