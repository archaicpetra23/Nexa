import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'
import { pasienService } from '@/services/pasienService'
import { pasienUpdateSchema } from '@/validators/pasien'
import { ALL_USER_ROLES, USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function parseId(value: string) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new Error('ID pasien tidak valid')
  return id
}

export async function GET(request: NextRequest, context: { params: { id: string } }) {
  try {
    await requireAuth(request, ALL_USER_ROLES)
    const data = await pasienService.detail(parseId(context.params.id))
    return apiSuccess(data, 'Detail pasien berhasil diambil')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function PUT(request: NextRequest, context: { params: { id: string } }) {
  try {
    const user = await requireAuth(request, [USER_ROLES.PETUGAS_RM, USER_ROLES.ADMIN_TI])
    const body = await request.json()
    const input = pasienUpdateSchema.parse(body)
    const data = await pasienService.update(user, parseId(context.params.id), input)
    return apiSuccess(data, 'Data pasien berhasil diperbarui')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function DELETE(request: NextRequest, context: { params: { id: string } }) {
  try {
    const user = await requireAuth(request, [USER_ROLES.PETUGAS_RM, USER_ROLES.ADMIN_TI])
    const data = await pasienService.softDelete(user, parseId(context.params.id))
    return apiSuccess(data, 'Data pasien berhasil diarsipkan')
  } catch (error) {
    return handleApiError(error)
  }
}
