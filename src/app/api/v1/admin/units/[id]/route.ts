import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'
import { adminService } from '@/services/adminService'
import { adminUnitSchema } from '@/validators/admin'
import { USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function parseId(value: string) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new Error('ID unit tidak valid')
  return id
}

export async function PUT(request: NextRequest, context: { params: { id: string } }) {
  try {
    const user = await requireAuth(request, [USER_ROLES.ADMIN_TI])
    const body = await request.json()
    const input = adminUnitSchema.parse(body)
    const data = await adminService.updateUnit(user, parseId(context.params.id), input.nama_unit)
    return apiSuccess(data, 'Unit berhasil diperbarui')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function DELETE(request: NextRequest, context: { params: { id: string } }) {
  try {
    const user = await requireAuth(request, [USER_ROLES.ADMIN_TI])
    const data = await adminService.deleteUnit(user, parseId(context.params.id))
    return apiSuccess(data, 'Unit berhasil dihapus')
  } catch (error) {
    return handleApiError(error)
  }
}
