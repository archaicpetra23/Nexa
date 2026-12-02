import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'
import { rekamMedisService } from '@/services/rekamMedisService'
import { rekamUpdateSchema } from '@/validators/rekamMedis'
import { ALL_USER_ROLES, USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function parseId(value: string) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new Error('ID rekam medis tidak valid')
  return id
}

export async function GET(request: NextRequest, context: { params: { id: string } }) {
  try {
    await requireAuth(request, ALL_USER_ROLES)
    const data = await rekamMedisService.detail(parseId(context.params.id))
    return apiSuccess(data, 'Detail rekam medis berhasil diambil')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function PUT(request: NextRequest, context: { params: { id: string } }) {
  try {
    const user = await requireAuth(request, [USER_ROLES.DOKTER_DPJP, USER_ROLES.ADMIN_TI])
    const body = await request.json()
    const input = rekamUpdateSchema.parse(body)
    const data = await rekamMedisService.update(user, parseId(context.params.id), input)
    return apiSuccess(data, 'Rekam medis berhasil diperbarui')
  } catch (error) {
    return handleApiError(error)
  }
}
