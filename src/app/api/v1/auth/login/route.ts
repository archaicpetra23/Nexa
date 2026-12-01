import bcrypt from 'bcryptjs'
import type { NextRequest } from 'next/server'
import {
  AUTH_COOKIE_NAME,
  RATE_LIMITS,
  authCookieOptions,
} from '@/lib/constants'
import { recordAuditLog } from '@/lib/audit'
import { toUserResponse } from '@/lib/dto'
import { handleApiError } from '@/lib/errors'
import { signAuthToken } from '@/lib/jwt'
import { prisma } from '@/lib/prisma'
import {
  consumeRateLimit,
  getClientIp,
  getLoginAttemptCount,
  resetRateLimit,
} from '@/lib/rateLimit'
import { apiError, apiSuccess } from '@/lib/response'
import { loginSchema } from '@/validators/auth'
import type { UserRole } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request)
    const attemptKey = `login:${ip}`
    const attempts = getLoginAttemptCount(ip)

    if (attempts.count >= RATE_LIMITS.loginFailures) {
      return apiError(
        `Terlalu banyak percobaan login. Coba lagi dalam ${attempts.retryAfterSeconds} detik.`,
        429,
      )
    }

    const body = await request.json().catch(() => null)
    const parsed = loginSchema.safeParse(body)
    if (!parsed.success) {
      return apiError(parsed.error.issues[0]?.message ?? 'Data login tidak valid', 422)
    }

    const user = await prisma.user.findFirst({
      where: { username: parsed.data.username, deleted_at: null },
      include: { role: true, unit: true },
    })

    const passwordMatches = user
      ? await bcrypt.compare(parsed.data.password, user.password_hash)
      : false

    if (!user || !passwordMatches) {
      consumeRateLimit(attemptKey, RATE_LIMITS.loginFailures, RATE_LIMITS.loginWindowMs)
      return apiError('Username atau password salah', 401)
    }

    resetRateLimit(attemptKey)

    const role = user.role.nama_role as UserRole
    const token = await signAuthToken({
      id_user: user.id_user,
      username: user.username,
      nama: user.nama,
      profesi: user.profesi,
      role,
      id_unit: user.id_unit,
      nama_unit: user.unit.nama_unit,
    })

    await recordAuditLog(prisma, {
      userId: user.id_user,
      table: 'users',
      action: 'LOGIN',
      recordId: user.id_user,
    })

    const response = apiSuccess(toUserResponse(user), 'Login berhasil')
    response.cookies.set(AUTH_COOKIE_NAME, token, authCookieOptions())
    return response
  } catch (error) {
    return handleApiError(error)
  }
}
