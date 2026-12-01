import { ALL_USER_ROLES, type UserRole } from '@/types'

export const AUTH_COOKIE_NAME = process.env.COOKIE_NAME?.trim() || 'jwt'
export const AUTH_TOKEN_TTL_SECONDS = 60 * 60 * 8
export const PASSWORD_HASH_ROUNDS = 12

export const RATE_LIMITS = {
  loginFailures: Number(process.env.LOGIN_RATE_LIMIT_MAX ?? 5),
  loginWindowMs: 60 * 1000,
  apiRequests: Number(process.env.API_RATE_LIMIT_MAX ?? 100),
  apiWindowMs: 60 * 1000,
} as const

export const RATE_LIMIT_ENABLED = process.env.RATE_LIMIT_ENABLED !== 'false'

export const PUBLIC_API_PATHS = ['/api/health', '/api/v1/auth/login'] as const

export const PAGE_ROLE_ACCESS: Readonly<Record<string, readonly UserRole[]>> = {
  '/dashboard': ALL_USER_ROLES,
  '/pasien': ALL_USER_ROLES,
  '/rekam-medis': ALL_USER_ROLES,
  '/klaim': [
    'admin_ti',
    'dokter_dpjp',
    'perawat',
    'petugas_casemix',
    'keuangan',
    'manajemen',
  ],
  '/keuangan': ['admin_ti', 'petugas_casemix', 'keuangan', 'manajemen'],
  '/laporan': ['admin_ti', 'petugas_casemix', 'keuangan', 'manajemen'],
  '/master': ['admin_ti', 'dokter_dpjp', 'perawat', 'petugas_casemix', 'manajemen'],
  '/admin': ['admin_ti'],
}

export const API_ROLE_ACCESS: Readonly<Record<string, readonly UserRole[]>> = {
  '/api/v1/admin': ['admin_ti'],
  '/api/v1/pasien': ALL_USER_ROLES,
  '/api/v1/rekam-medis': ALL_USER_ROLES,
  '/api/v1/master': ['admin_ti', 'dokter_dpjp', 'perawat', 'petugas_casemix', 'manajemen'],
  '/api/v1/klaim': [
    'admin_ti',
    'dokter_dpjp',
    'perawat',
    'petugas_casemix',
    'keuangan',
    'manajemen',
  ],
  '/api/v1/analytics': ALL_USER_ROLES,
  '/api/v1/auth': ALL_USER_ROLES,
}

export const PROTECTED_PAGE_PREFIXES = Object.keys(PAGE_ROLE_ACCESS)

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

export function canRoleAccessPath(role: UserRole, pathname: string) {
  const match = Object.entries({ ...PAGE_ROLE_ACCESS, ...API_ROLE_ACCESS })
    .filter(([prefix]) => matchesPrefix(pathname, prefix))
    .sort(([a], [b]) => b.length - a.length)[0]

  if (!match) return true
  return match[1].includes(role)
}

export function isPublicApiPath(pathname: string) {
  return PUBLIC_API_PATHS.some((path) => matchesPrefix(pathname, path))
}

export function isProtectedPagePath(pathname: string) {
  return PROTECTED_PAGE_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix))
}

export function resolveCookieSecure() {
  if (process.env.COOKIE_SECURE === 'true') return true
  if (process.env.COOKIE_SECURE === 'false') return false
  return process.env.NODE_ENV === 'production'
}

export function authCookieOptions() {
  return {
    httpOnly: true,
    secure: resolveCookieSecure(),
    sameSite: 'lax' as const,
    path: '/',
    maxAge: AUTH_TOKEN_TTL_SECONDS,
  }
}

export function expiredAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: resolveCookieSecure(),
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 0,
  }
}
