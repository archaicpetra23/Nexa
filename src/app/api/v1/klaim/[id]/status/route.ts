import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'
import { klaimService } from '@/services/klaimService'
import { klaimStatusSchema } from '@/validators/klaim'
import { USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function parseId(value: string) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new Error('ID klaim tidak valid')
  return id
}

export async function PATCH(request: NextRequest, context: { params: { id: string } }) {
  try {
    const user = await requireAuth(request, [USER_ROLES.PETUGAS_CASEMIX, USER_ROLES.ADMIN_TI])
    const body = await request.json()
    const input = klaimStatusSchema.parse(body)
    const data = await klaimService.updateStatus(user, parseId(context.params.id), input)
    return apiSuccess(data, 'Status klaim berhasil diperbarui')
  } catch (error) {
    return handleApiError(error)
  }
}
