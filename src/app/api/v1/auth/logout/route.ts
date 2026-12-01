import type { NextRequest } from 'next/server'
import { recordAuditLog } from '@/lib/audit'
import { requireAuth } from '@/lib/auth'
import { AUTH_COOKIE_NAME, expiredAuthCookieOptions } from '@/lib/constants'
import { toAuthUserResponse } from '@/lib/dto'
import { handleApiError } from '@/lib/errors'
import { verifyAuthToken } from '@/lib/jwt'
import { prisma } from '@/lib/prisma'
import { apiSuccess } from '@/lib/response'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get(AUTH_COOKIE_NAME)?.value
    const payload = token ? await verifyAuthToken(token) : null

    if (payload) {
      const userId = Number(payload.sub)
      if (Number.isInteger(userId) && userId > 0) {
        try {
          await recordAuditLog(prisma, {
            userId,
            table: 'users',
            action: 'LOGOUT',
            recordId: userId,
          })
        } catch (error) {
          console.error('[auth] Failed to write logout audit log', error)
        }
      }
    }

    const response = apiSuccess(null, 'Logout berhasil')
    response.cookies.set(AUTH_COOKIE_NAME, '', expiredAuthCookieOptions())
    return response
  } catch (error) {
    return handleApiError(error)
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request)
    return apiSuccess(toAuthUserResponse(user), 'Sesi aktif')
  } catch (error) {
    return handleApiError(error)
  }
}
