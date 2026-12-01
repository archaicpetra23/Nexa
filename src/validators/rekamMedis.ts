import { z } from 'zod'
import { DIAGNOSIS_TYPE, JENIS_PERAWATAN } from '@/types'

const isoDate = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Tanggal tidak valid')

export const rekamSearchSchema = z.object({
  pasien_id: z.coerce.number().int().positive().optional(),
  status: z.enum(['all', 'aktif', 'selesai']).default('all'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
})

export type RekamSearchInput = z.infer<typeof rekamSearchSchema>

export const rekamCreateSchema = z
  .object({
    id_pasien: z.coerce.number().int().positive('Pasien wajib dipilih'),
    id_dokter: z.coerce.number().int().positive('Dokter DPJP wajib dipilih'),
    tanggal_kunjungan: isoDate.optional(),
    tanggal_pulang: isoDate.optional().nullable(),
    jenis_perawatan: z.enum([JENIS_PERAWATAN.RAWAT_JALAN, JENIS_PERAWATAN.RAWAT_INAP], {
      required_error: 'Jenis perawatan wajib dipilih',
    }),
    keluhan: z
      .string({ required_error: 'Keluhan wajib diisi' })
      .trim()
      .min(1, 'Keluhan wajib diisi')
      .max(4000, 'Keluhan maksimal 4000 karakter'),
    catatan: z.string().trim().max(4000).optional().nullable(),
  })
  .refine(
    (data) => {
      if (!data.tanggal_pulang || !data.tanggal_kunjungan) return true
      return new Date(data.tanggal_pulang).getTime() >= new Date(data.tanggal_kunjungan).getTime()
    },
    { message: 'Tanggal pulang tidak boleh lebih awal dari tanggal kunjungan', path: ['tanggal_pulang'] },
  )

export type RekamCreateInput = z.infer<typeof rekamCreateSchema>

export const rekamUpdateSchema = z
  .object({
    id_dokter: z.coerce.number().int().positive().optional(),
    tanggal_pulang: isoDate.optional().nullable(),
    jenis_perawatan: z
      .enum([JENIS_PERAWATAN.RAWAT_JALAN, JENIS_PERAWATAN.RAWAT_INAP])
      .optional(),
    keluhan: z.string().trim().min(1).max(4000).optional(),
    catatan: z.string().trim().max(4000).optional().nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, 'Tidak ada data yang diperbarui')

export type RekamUpdateInput = z.infer<typeof rekamUpdateSchema>

export const diagnosisCreateSchema = z.object({
  kode_icd10: z
    .string({ required_error: 'Kode ICD-10 wajib diisi' })
    .trim()
    .min(1, 'Kode ICD-10 wajib diisi')
    .max(10),
  jenis: z.enum([DIAGNOSIS_TYPE.PRIMER, DIAGNOSIS_TYPE.SEKUNDER], {
    required_error: 'Jenis diagnosis wajib dipilih',
  }),
})

export type DiagnosisInput = z.infer<typeof diagnosisCreateSchema>

export const tindakanCreateSchema = z.object({
  kode_tindakan: z
    .string({ required_error: 'Kode tindakan wajib diisi' })
    .trim()
    .min(1, 'Kode tindakan wajib diisi')
    .max(10),
  jumlah: z.coerce
    .number()
    .int('Jumlah tindakan harus bilangan bulat')
    .min(1, 'Jumlah tindakan minimal 1')
    .max(999, 'Jumlah tindakan maksimal 999'),
})

export type TindakanInput = z.infer<typeof tindakanCreateSchema>
