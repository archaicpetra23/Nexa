import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiPaginated, apiSuccess } from '@/lib/response'
import { adminService } from '@/services/adminService'
import { adminUserCreateSchema, adminUserSearchSchema } from '@/validators/admin'
import { USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request, [USER_ROLES.ADMIN_TI])
    const params = adminUserSearchSchema.parse({
      search: request.nextUrl.searchParams.get('search') ?? '',
      role: request.nextUrl.searchParams.get('role') ?? '',
      page: request.nextUrl.searchParams.get('page') ?? '1',
      limit: request.nextUrl.searchParams.get('limit') ?? '10',
    })

    const data = await adminService.listUsers(user, params)
    return apiPaginated(data, 'Daftar pengguna berhasil diambil')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request, [USER_ROLES.ADMIN_TI])
    const body = await request.json()
    const input = adminUserCreateSchema.parse(body)
    const data = await adminService.createUser(user, input)
    return apiSuccess(data, 'Pengguna berhasil dibuat', 201)
  } catch (error) {
    return handleApiError(error)
  }
}
