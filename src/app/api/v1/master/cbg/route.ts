import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'
import { masterService } from '@/services/masterService'
import { ALL_USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request, ALL_USER_ROLES)
    const data = await masterService.tarifList()
    return apiSuccess(data, 'Daftar tarif INA-CBGs berhasil diambil')
  } catch (error) {
    return handleApiError(error)
  }
}
