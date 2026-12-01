import { z } from 'zod'

const isoDateOnly = /^\d{4}-\d{2}-\d{2}$/

export const pasienSearchSchema = z.object({
  search: z.string().trim().max(100).optional().default(''),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
})

export type PasienSearchInput = z.infer<typeof pasienSearchSchema>

export const pasienCreateSchema = z.object({
  nik: z
    .string({ required_error: 'NIK wajib diisi' })
    .trim()
    .regex(/^\d{16}$/, 'NIK harus terdiri dari 16 digit angka'),
  no_bpjs: z
    .string()
    .trim()
    .regex(/^\d{13}$/, 'Nomor BPJS harus terdiri dari 13 digit angka')
    .optional()
    .nullable()
    .or(z.literal('').transform(() => null)),
  nama: z
    .string({ required_error: 'Nama pasien wajib diisi' })
    .trim()
    .min(1, 'Nama pasien wajib diisi')
    .max(100, 'Nama pasien maksimal 100 karakter'),
  tanggal_lahir: z
    .string({ required_error: 'Tanggal lahir wajib diisi' })
    .trim()
    .regex(isoDateOnly, 'Format tanggal lahir harus YYYY-MM-DD')
    .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)), 'Tanggal lahir tidak valid')
    .refine(
      (value) => new Date(`${value}T00:00:00.000Z`).getTime() <= Date.now(),
      'Tanggal lahir tidak boleh di masa depan',
    ),
  jenis_kelamin: z.enum(['L', 'P'], {
    required_error: 'Jenis kelamin wajib dipilih',
    invalid_type_error: 'Jenis kelamin harus L atau P',
  }),
  alamat: z
    .string({ required_error: 'Alamat wajib diisi' })
    .trim()
    .min(1, 'Alamat wajib diisi')
    .max(1000, 'Alamat maksimal 1000 karakter'),
  no_hp: z
    .string()
    .trim()
    .regex(/^\d{10,15}$/, 'Nomor HP harus 10 sampai 15 digit angka')
    .optional()
    .nullable()
    .or(z.literal('').transform(() => null)),
})

export const pasienUpdateSchema = pasienCreateSchema

export type PasienInput = z.infer<typeof pasienCreateSchema>

export const pasienIdSchema = z.coerce.number().int().positive()
