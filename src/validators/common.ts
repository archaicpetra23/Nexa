import { z } from 'zod'

export const idParamSchema = z.coerce.number().int().positive()

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
})

export type PaginationInput = z.infer<typeof paginationSchema>
