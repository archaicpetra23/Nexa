import { describe, expect, it } from 'vitest'
import {
  canCreateRekam,
  canEditDiagnosis,
  canEditRekamHeader,
  canEditTindakan,
  canGroupClaim,
  canManageUsers,
  canReadAuditLog,
  canReadClaim,
  canUpdateClaimStatus,
  canVerifyClaim,
} from '@/lib/permissions'
import { USER_ROLES, type UserRole } from '@/types'
import type { AuthUser } from '@/types/auth'

function user(role: UserRole, id = 1): AuthUser {
  return {
    id_user: id,
    username: `${role}.uji`,
    nama: 'Pengguna Uji',
    profesi: role,
    role,
    id_unit: 1,
    nama_unit: 'Unit Uji',
  }
}

describe('RBAC matriks', () => {
  it('petugas_rm dan admin_ti dapat membuka kunjungan', () => {
    expect(canCreateRekam(user(USER_ROLES.PETUGAS_RM))).toBe(true)
    expect(canCreateRekam(user(USER_ROLES.ADMIN_TI))).toBe(true)
    expect(canCreateRekam(user(USER_ROLES.DOKTER_DPJP))).toBe(false)
  })

  it('perawat dan admin_ti dapat mencatat tindakan', () => {
    expect(canEditTindakan(user(USER_ROLES.PERAWAT))).toBe(true)
    expect(canEditTindakan(user(USER_ROLES.ADMIN_TI))).toBe(true)
    expect(canEditTindakan(user(USER_ROLES.DOKTER_DPJP))).toBe(false)
    expect(canEditTindakan(user(USER_ROLES.PETUGAS_CASEMIX))).toBe(false)
  })

  it('petugas_casemix dan admin_ti dapat membentuk serta mengubah status klaim', () => {
    expect(canGroupClaim(user(USER_ROLES.PETUGAS_CASEMIX))).toBe(true)
    expect(canGroupClaim(user(USER_ROLES.ADMIN_TI))).toBe(true)
    expect(canUpdateClaimStatus(user(USER_ROLES.PETUGAS_CASEMIX))).toBe(true)
    expect(canUpdateClaimStatus(user(USER_ROLES.ADMIN_TI))).toBe(true)
    expect(canUpdateClaimStatus(user(USER_ROLES.KEUANGAN))).toBe(false)
    expect(canVerifyClaim(user(USER_ROLES.KEUANGAN))).toBe(true)
    expect(canVerifyClaim(user(USER_ROLES.ADMIN_TI))).toBe(true)
    expect(canVerifyClaim(user(USER_ROLES.PETUGAS_CASEMIX))).toBe(false)
  })

  it('petugas_rm tidak dapat membaca klaim', () => {
    expect(canReadClaim(user(USER_ROLES.PETUGAS_RM))).toBe(false)
    expect(canReadClaim(user(USER_ROLES.KEUANGAN))).toBe(true)
    expect(canReadClaim(user(USER_ROLES.MANAJEMEN))).toBe(true)
  })

  it('hanya admin_ti yang dapat mengelola pengguna dan membaca audit log', () => {
    expect(canManageUsers(user(USER_ROLES.ADMIN_TI))).toBe(true)
    expect(canManageUsers(user(USER_ROLES.MANAJEMEN))).toBe(false)
    expect(canReadAuditLog(user(USER_ROLES.ADMIN_TI))).toBe(true)
    expect(canReadAuditLog(user(USER_ROLES.PETUGAS_RM))).toBe(false)
  })
})

describe('IDOR kepemilikan rekam medis', () => {
  it('dokter DPJP hanya dapat mengubah rekam medis miliknya', () => {
    const dokter = user(USER_ROLES.DOKTER_DPJP, 7)
    expect(canEditRekamHeader(dokter, { id_dokter: 7 })).toBe(true)
    expect(canEditRekamHeader(dokter, { id_dokter: 8 })).toBe(false)
    expect(canEditDiagnosis(dokter, { id_dokter: 8 })).toBe(false)
  })

  it('admin_ti dapat mengubah rekam medis dan diagnosis milik dokter mana pun', () => {
    const admin = user(USER_ROLES.ADMIN_TI, 99)
    expect(canEditRekamHeader(admin, { id_dokter: 7 })).toBe(true)
    expect(canEditDiagnosis(admin, { id_dokter: 7 })).toBe(true)
  })

  it('perawat tidak dapat mengubah diagnosis meski memiliki akses klinis', () => {
    expect(canEditDiagnosis(user(USER_ROLES.PERAWAT), { id_dokter: 1 })).toBe(false)
  })
})
