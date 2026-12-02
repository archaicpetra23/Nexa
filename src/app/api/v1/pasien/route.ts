import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiPaginated, apiSuccess } from '@/lib/response'
import { pasienService } from '@/services/pasienService'
import { pasienCreateSchema, pasienSearchSchema } from '@/validators/pasien'
import { ALL_USER_ROLES, USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request, ALL_USER_ROLES)
    const params = pasienSearchSchema.parse({
      search: request.nextUrl.searchParams.get('search') ?? '',
      page: request.nextUrl.searchParams.get('page') ?? '1',
      limit: request.nextUrl.searchParams.get('limit') ?? '10',
    })

    const data = await pasienService.list(params)
    return apiPaginated(data, 'Daftar pasien berhasil diambil')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request, [USER_ROLES.PETUGAS_RM, USER_ROLES.ADMIN_TI])
    const body = await request.json()
    const input = pasienCreateSchema.parse(body)
    const data = await pasienService.create(user, input)
    return apiSuccess(data, 'Pasien berhasil didaftarkan', 201)
  } catch (error) {
    return handleApiError(error)
  }
}
