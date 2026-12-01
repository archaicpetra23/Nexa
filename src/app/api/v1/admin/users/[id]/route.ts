import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'
import { adminService } from '@/services/adminService'
import { adminUserUpdateSchema } from '@/validators/admin'
import { USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function parseId(value: string) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new Error('ID pengguna tidak valid')
  return id
}

export async function PUT(request: NextRequest, context: { params: { id: string } }) {
  try {
    const user = await requireAuth(request, [USER_ROLES.ADMIN_TI])
    const body = await request.json()
    const input = adminUserUpdateSchema.parse(body)
    const data = await adminService.updateUser(user, parseId(context.params.id), input)
    return apiSuccess(data, 'Data pengguna berhasil diperbarui')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function DELETE(request: NextRequest, context: { params: { id: string } }) {
  try {
    const user = await requireAuth(request, [USER_ROLES.ADMIN_TI])
    const data = await adminService.softDeleteUser(user, parseId(context.params.id))
    return apiSuccess(data, 'Pengguna berhasil dinonaktifkan')
  } catch (error) {
    return handleApiError(error)
  }
}
