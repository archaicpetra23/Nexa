import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { toAuthUserResponse } from '@/lib/dto'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request)
    return apiSuccess(toAuthUserResponse(user), 'Identitas pengguna berhasil diambil')
  } catch (error) {
    return handleApiError(error)
  }
}
