import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'
import { adminService } from '@/services/adminService'
import { adminRoleSchema } from '@/validators/admin'
import { USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request, [USER_ROLES.ADMIN_TI])
    const data = await adminService.listRoles(user)
    return apiSuccess(data, 'Daftar role berhasil diambil')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request, [USER_ROLES.ADMIN_TI])
    const body = await request.json()
    const input = adminRoleSchema.parse(body)
    const data = await adminService.createRole(user, input.nama_role)
    return apiSuccess(data, 'Role berhasil dibuat', 201)
  } catch (error) {
    return handleApiError(error)
  }
}
