import type { UserRole } from '@/types'
import type { AuthUser, UserResponseDTO } from '@/types/auth'

interface UserWithRelations {
  id_user: number
  nama: string
  username: string
  profesi: string
  id_unit: number
  role: { nama_role: string }
  unit: { nama_unit: string }
}

export function toUserResponse(user: UserWithRelations): UserResponseDTO {
  return {
    id_user: user.id_user,
    nama: user.nama,
    username: user.username,
    profesi: user.profesi,
    role: user.role.nama_role as UserRole,
    unit: user.unit.nama_unit,
  }
}

export function toAuthUserResponse(user: AuthUser): UserResponseDTO {
  return {
    id_user: user.id_user,
    nama: user.nama,
    username: user.username,
    profesi: user.profesi,
    role: user.role,
    unit: user.nama_unit,
  }
}
