import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'
import { analyticsService } from '@/services/analyticsService'
import { ALL_USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
})

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request, ALL_USER_ROLES)
    const params = querySchema.parse({
      limit: request.nextUrl.searchParams.get('limit') ?? '10',
      year: request.nextUrl.searchParams.get('year') ?? undefined,
    })

    const data = await analyticsService.topDiseases(params.limit, params.year)
    return apiSuccess(data, 'Data diagnosis terbanyak berhasil diambil')
  } catch (error) {
    return handleApiError(error)
  }
}
