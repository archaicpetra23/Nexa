import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'
import { rekamMedisService } from '@/services/rekamMedisService'
import { tindakanCreateSchema } from '@/validators/rekamMedis'
import { USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function parseId(value: string) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new Error('ID tidak valid')
  return id
}

export async function PUT(
  request: NextRequest,
  context: { params: { id: string; detailId: string } },
) {
  try {
    const user = await requireAuth(request, [USER_ROLES.PERAWAT, USER_ROLES.ADMIN_TI])
    const body = await request.json()
    const input = tindakanCreateSchema.pick({ jumlah: true }).parse(body)
    const data = await rekamMedisService.updateTindakan(
      user,
      parseId(context.params.id),
      parseId(context.params.detailId),
      input.jumlah,
    )
    return apiSuccess(data, 'Jumlah tindakan berhasil diperbarui')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: { id: string; detailId: string } },
) {
  try {
    const user = await requireAuth(request, [USER_ROLES.PERAWAT, USER_ROLES.ADMIN_TI])
    const data = await rekamMedisService.removeTindakan(
      user,
      parseId(context.params.id),
      parseId(context.params.detailId),
    )
    return apiSuccess(data, 'Tindakan berhasil dihapus')
  } catch (error) {
    return handleApiError(error)
  }
}
