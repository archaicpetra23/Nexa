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
    const query = request.nextUrl.searchParams.get('q') ?? ''
    const data = await masterService.searchIcd9(query)
    return apiSuccess(data, 'Hasil pencarian ICD-9 CM berhasil diambil')
  } catch (error) {
    return handleApiError(error)
  }
}
