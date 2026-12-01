import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'
import { rekamMedisService } from '@/services/rekamMedisService'
import { ALL_USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request, ALL_USER_ROLES)
    const data = await rekamMedisService.listDoctors()
    return apiSuccess(data, 'Daftar dokter DPJP berhasil diambil')
  } catch (error) {
    return handleApiError(error)
  }
}
