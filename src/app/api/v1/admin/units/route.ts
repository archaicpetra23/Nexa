import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'
import { adminService } from '@/services/adminService'
import { adminUnitSchema } from '@/validators/admin'
import { USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request, [USER_ROLES.ADMIN_TI])
    const data = await adminService.listUnits(user)
    return apiSuccess(data, 'Daftar unit berhasil diambil')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request, [USER_ROLES.ADMIN_TI])
    const body = await request.json()
    const input = adminUnitSchema.parse(body)
    const data = await adminService.createUnit(user, input.nama_unit)
    return apiSuccess(data, 'Unit berhasil dibuat', 201)
  } catch (error) {
    return handleApiError(error)
  }
}
