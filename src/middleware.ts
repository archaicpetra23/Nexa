import { NextResponse, type NextRequest } from 'next/server'
import {
  AUTH_COOKIE_NAME,
  RATE_LIMITS,
  RATE_LIMIT_ENABLED,
  canRoleAccessPath,
  isProtectedPagePath,
  isPublicApiPath,
} from '@/lib/constants'
import { verifyAuthToken } from '@/lib/jwt'
import { consumeRateLimit, getClientIp } from '@/lib/rateLimit'

function jsonError(message: string, status: number, retryAfterSeconds?: number) {
  const headers: Record<string, string> = {
    'Cache-Control': 'no-store, max-age=0',
  }
  if (retryAfterSeconds) headers['Retry-After'] = String(retryAfterSeconds)

  return NextResponse.json(
    { success: false, message, data: null },
    { status, headers },
  )
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value
  const payload = token ? await verifyAuthToken(token) : null

  if (pathname.startsWith('/api/')) {
    if (isPublicApiPath(pathname)) return NextResponse.next()

    if (RATE_LIMIT_ENABLED) {
      const limit = consumeRateLimit(
        `api:${getClientIp(request)}`,
        RATE_LIMITS.apiRequests,
        RATE_LIMITS.apiWindowMs,
      )
      if (!limit.allowed) {
        return jsonError('Terlalu banyak permintaan. Coba lagi sebentar lagi.', 429, limit.retryAfterSeconds)
      }
    }

    if (!payload) return jsonError('Sesi tidak valid atau sudah berakhir', 401)
    if (!canRoleAccessPath(payload.role, pathname)) {
      return jsonError('Anda tidak memiliki izin untuk mengakses sumber daya ini', 403)
    }

    return NextResponse.next()
  }

  if (pathname === '/login' && payload) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  if (isProtectedPagePath(pathname)) {
    if (!payload) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('next', `${pathname}${search}`)
      return NextResponse.redirect(loginUrl)
    }

    if (!canRoleAccessPath(payload.role, pathname)) {
      return NextResponse.redirect(new URL('/dashboard?forbidden=1', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt)$).*)',
  ],
}
