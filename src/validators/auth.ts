import { z } from 'zod'

export const loginSchema = z.object({
  username: z
    .string({ required_error: 'Username wajib diisi' })
    .trim()
    .min(1, 'Username wajib diisi')
    .max(50, 'Username maksimal 50 karakter'),
  password: z
    .string({ required_error: 'Password wajib diisi' })
    .min(1, 'Password wajib diisi')
    .max(200, 'Password maksimal 200 karakter'),
})

export type LoginInput = z.infer<typeof loginSchema>
