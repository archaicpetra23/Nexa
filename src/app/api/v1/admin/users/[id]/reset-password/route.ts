import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'
import { adminService } from '@/services/adminService'
import { adminPasswordResetSchema } from '@/validators/admin'
import { USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function parseId(value: string) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new Error('ID pengguna tidak valid')
  return id
}

export async function POST(request: NextRequest, context: { params: { id: string } }) {
  try {
    const user = await requireAuth(request, [USER_ROLES.ADMIN_TI])
    const body = await request.json()
    const input = adminPasswordResetSchema.parse(body)
    const data = await adminService.resetPassword(user, parseId(context.params.id), input.password)
    return apiSuccess(data, 'Password pengguna berhasil direset')
  } catch (error) {
    return handleApiError(error)
  }
}
