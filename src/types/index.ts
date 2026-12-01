export const USER_ROLES = {
  ADMIN_TI: 'admin_ti',
  PETUGAS_RM: 'petugas_rm',
  DOKTER_DPJP: 'dokter_dpjp',
  PERAWAT: 'perawat',
  PETUGAS_CASEMIX: 'petugas_casemix',
  KEUANGAN: 'keuangan',
  MANAJEMEN: 'manajemen',
} as const

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES]

export const ALL_USER_ROLES = Object.values(USER_ROLES)

export const KLAIM_STATUS = {
  DRAFT: 'draft',
  PENDING: 'pending',
  DISETUJUI: 'disetujui',
  DITOLAK: 'ditolak',
} as const

export type KlaimStatus = (typeof KLAIM_STATUS)[keyof typeof KLAIM_STATUS]

export const ALL_KLAIM_STATUS = Object.values(KLAIM_STATUS)

export const JENIS_PERAWATAN = {
  RAWAT_JALAN: 'rawat_jalan',
  RAWAT_INAP: 'rawat_inap',
} as const

export type JenisPerawatan = (typeof JENIS_PERAWATAN)[keyof typeof JENIS_PERAWATAN]

export const DIAGNOSIS_TYPE = {
  PRIMER: 'primer',
  SEKUNDER: 'sekunder',
} as const

export type DiagnosisType = (typeof DIAGNOSIS_TYPE)[keyof typeof DIAGNOSIS_TYPE]

export const LOG_ACTIVITY = {
  INSERT: 'INSERT',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  LOGIN: 'LOGIN',
  LOGOUT: 'LOGOUT',
} as const

export type LogActivity = (typeof LOG_ACTIVITY)[keyof typeof LOG_ACTIVITY]

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T | null
}

export interface PaginatedData<T> {
  items: T[]
  total: number
  page: number
  limit: number
}
