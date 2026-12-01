import { z } from 'zod'
import { ALL_USER_ROLES, type UserRole } from '@/types'
import type { AuthUser } from '@/types/auth'

const authTokenSchema = z.object({
  sub: z.string().min(1),
  username: z.string().min(1),
  nama: z.string().min(1),
  role: z.custom<UserRole>(
    (value) => typeof value === 'string' && ALL_USER_ROLES.includes(value as UserRole),
  ),
  id_unit: z.number().int().positive(),
  nama_unit: z.string().min(1),
})

export type AuthTokenPayload = z.infer<typeof authTokenSchema>

function jwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be set and at least 32 characters long')
  }
  return new TextEncoder().encode(secret)
}

export async function signAuthToken(user: AuthUser): Promise<string> {
  const { SignJWT } = await import('jose')
  return new SignJWT({
    username: user.username,
    nama: user.nama,
    role: user.role,
    id_unit: user.id_unit,
    nama_unit: user.nama_unit,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(user.id_user))
    .setIssuedAt()
    .setExpirationTime('8h')
    .sign(jwtSecret())
}

export async function verifyAuthToken(token: string): Promise<AuthTokenPayload | null> {
  try {
    const { jwtVerify } = await import('jose')
    const { payload } = await jwtVerify(token, jwtSecret(), { algorithms: ['HS256'] })
    const parsed = authTokenSchema.safeParse(payload)
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}
