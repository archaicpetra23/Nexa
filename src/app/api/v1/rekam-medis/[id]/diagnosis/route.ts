import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'
import { rekamMedisService } from '@/services/rekamMedisService'
import { diagnosisCreateSchema } from '@/validators/rekamMedis'
import { USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function parseId(value: string) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new Error('ID rekam medis tidak valid')
  return id
}

export async function POST(request: NextRequest, context: { params: { id: string } }) {
  try {
    const user = await requireAuth(request, [USER_ROLES.DOKTER_DPJP, USER_ROLES.ADMIN_TI])
    const body = await request.json()
    const input = diagnosisCreateSchema.parse(body)
    const data = await rekamMedisService.addDiagnosis(user, parseId(context.params.id), input)
    return apiSuccess(data, 'Diagnosis berhasil ditambahkan', 201)
  } catch (error) {
    return handleApiError(error)
  }
}
