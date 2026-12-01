import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'
import { klaimService } from '@/services/klaimService'
import { USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function parseId(value: string) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new Error('ID klaim tidak valid')
  return id
}

export async function GET(request: NextRequest, context: { params: { id: string } }) {
  try {
    await requireAuth(request, [
      USER_ROLES.ADMIN_TI,
      USER_ROLES.DOKTER_DPJP,
      USER_ROLES.PERAWAT,
      USER_ROLES.PETUGAS_CASEMIX,
      USER_ROLES.KEUANGAN,
      USER_ROLES.MANAJEMEN,
    ])
    const data = await klaimService.detail(parseId(context.params.id))
    return apiSuccess(data, 'Detail klaim berhasil diambil')
  } catch (error) {
    return handleApiError(error)
  }
}
