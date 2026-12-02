import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'
import { rekamMedisService } from '@/services/rekamMedisService'
import { USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function parseId(value: string) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new Error('ID tidak valid')
  return id
}

export async function DELETE(
  request: NextRequest,
  context: { params: { id: string; diagnosisId: string } },
) {
  try {
    const user = await requireAuth(request, [USER_ROLES.DOKTER_DPJP, USER_ROLES.ADMIN_TI])
    const data = await rekamMedisService.removeDiagnosis(
      user,
      parseId(context.params.id),
      parseId(context.params.diagnosisId),
    )
    return apiSuccess(data, 'Diagnosis berhasil dihapus')
  } catch (error) {
    return handleApiError(error)
  }
}
