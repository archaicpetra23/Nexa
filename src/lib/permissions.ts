import { USER_ROLES } from '@/types'
import type { UserRole } from '@/types'
import type { AuthUser } from '@/types/auth'

interface RekamOwnership {
  id_dokter: number
}

export function canReadClinical(_user: AuthUser) {
  return true
}

export function canCreateRekam(user: AuthUser) {
  return user.role === USER_ROLES.PETUGAS_RM
}

export function canEditRekamHeader(user: AuthUser, rekam: RekamOwnership) {
  return user.role === USER_ROLES.DOKTER_DPJP && rekam.id_dokter === user.id_user
}

export function canEditDiagnosis(user: AuthUser, rekam: RekamOwnership) {
  return user.role === USER_ROLES.DOKTER_DPJP && rekam.id_dokter === user.id_user
}

export function canEditTindakan(user: AuthUser) {
  return user.role === USER_ROLES.PERAWAT
}

export function canGroupClaim(user: AuthUser) {
  return user.role === USER_ROLES.PETUGAS_CASEMIX
}

export function canUpdateClaimStatus(user: AuthUser) {
  return user.role === USER_ROLES.PETUGAS_CASEMIX
}

export function canVerifyClaim(user: AuthUser) {
  return user.role === USER_ROLES.KEUANGAN
}

export function canReadClaim(user: AuthUser) {
  const roles: readonly UserRole[] = [
    USER_ROLES.ADMIN_TI,
    USER_ROLES.DOKTER_DPJP,
    USER_ROLES.PERAWAT,
    USER_ROLES.PETUGAS_CASEMIX,
    USER_ROLES.KEUANGAN,
    USER_ROLES.MANAJEMEN,
  ]
  return roles.includes(user.role)
}

export function canManageUsers(user: AuthUser) {
  return user.role === USER_ROLES.ADMIN_TI
}

export function canReadAuditLog(user: AuthUser) {
  return user.role === USER_ROLES.ADMIN_TI
}

export function isAdmin(user: AuthUser) {
  return user.role === USER_ROLES.ADMIN_TI
}
