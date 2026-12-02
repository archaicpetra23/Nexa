import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiPaginated, apiSuccess } from '@/lib/response'
import { rekamMedisService } from '@/services/rekamMedisService'
import { rekamCreateSchema, rekamSearchSchema } from '@/validators/rekamMedis'
import { ALL_USER_ROLES, USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request, ALL_USER_ROLES)
    const searchParams = request.nextUrl.searchParams
    const params = rekamSearchSchema.parse({
      pasien_id: searchParams.get('pasien_id') ?? undefined,
      status: searchParams.get('status') ?? 'all',
      page: searchParams.get('page') ?? '1',
      limit: searchParams.get('limit') ?? '10',
    })

    const data = await rekamMedisService.list(params)
    return apiPaginated(data, 'Daftar rekam medis berhasil diambil')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request, [USER_ROLES.PETUGAS_RM, USER_ROLES.ADMIN_TI])
    const body = await request.json()
    const input = rekamCreateSchema.parse(body)
    const data = await rekamMedisService.create(user, input)
    return apiSuccess(data, 'Kunjungan berhasil dibuka', 201)
  } catch (error) {
    return handleApiError(error)
  }
}
