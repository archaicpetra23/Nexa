import { cookies } from 'next/headers'
import { cache } from 'react'
import type { NextRequest } from 'next/server'
import { AUTH_COOKIE_NAME } from '@/lib/constants'
import { ForbiddenError, UnauthorizedError } from '@/lib/errors'
import { verifyAuthToken } from '@/lib/jwt'
import { prisma } from '@/lib/prisma'
import type { UserRole } from '@/types'
import type { AuthUser } from '@/types/auth'

async function loadUserFromToken(token: string): Promise<AuthUser | null> {
  const payload = await verifyAuthToken(token)
  if (!payload) return null

  const idUser = Number(payload.sub)
  if (!Number.isInteger(idUser) || idUser <= 0) return null

  const user = await prisma.user.findFirst({
    where: { id_user: idUser, deleted_at: null },
    include: { role: true, unit: true },
  })

  if (!user) return null

  return {
    id_user: user.id_user,
    username: user.username,
    nama: user.nama,
    profesi: user.profesi,
    role: user.role.nama_role as UserRole,
    id_unit: user.id_unit,
    nama_unit: user.unit.nama_unit,
  }
}

export async function getAuthUserFromRequest(request: NextRequest): Promise<AuthUser | null> {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value
  if (!token) return null
  return loadUserFromToken(token)
}

export async function requireAuth(
  request: NextRequest,
  allowedRoles?: readonly UserRole[],
): Promise<AuthUser> {
  const user = await getAuthUserFromRequest(request)
  if (!user) throw new UnauthorizedError()
  if (allowedRoles && !allowedRoles.includes(user.role)) throw new ForbiddenError()
  return user
}

export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const token = cookies().get(AUTH_COOKIE_NAME)?.value
  if (!token) return null
  return loadUserFromToken(token)
})

export async function requireCurrentUser(
  allowedRoles?: readonly UserRole[],
): Promise<AuthUser> {
  const user = await getCurrentUser()
  if (!user) throw new UnauthorizedError()
  if (allowedRoles && !allowedRoles.includes(user.role)) throw new ForbiddenError()
  return user
}
