import type { UserRole } from '@/types'

export interface AuthUser {
  id_user: number
  username: string
  nama: string
  profesi: string
  role: UserRole
  id_unit: number
  nama_unit: string
}

export interface UserResponseDTO {
  id_user: number
  nama: string
  username: string
  profesi: string
  role: UserRole
  unit: string
}
