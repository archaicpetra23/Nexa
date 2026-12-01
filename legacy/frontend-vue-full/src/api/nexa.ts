import { apiRequest, toQuery } from './client'
import type {
  AuthUser,
  Paginated,
  AdminUser,
  Pasien,
  CreatePasienRequest,
  RekamMedis,
  CreateRekamMedisRequest,
  UpdateRekamMedisRequest,
  AddDiagnosisRequest,
  AddTindakanRequest,
  DiagnosisItem,
  TindakanItem,
  Klaim,
  CreateKlaimRequest,
  UpdateStatusKlaimRequest,
  DashboardStats,
  AnalyticsKlaimBulanan,
  AnalyticsKlaimStatus,
  AnalyticsPasienPerBulan,
  AnalyticsTopDiagnosis,
  AnalyticsTopTindakan,
  AnalyticsRevenue,
  ICD10,
  ICD9,
  CBGS,
  Role,
  Unit,
  Dokter,
  AuditLog,
} from './types'

// ==================== AUTH API ====================
export const authApi = {
  login: (username: string, password: string) =>
    apiRequest<{ user: AuthUser; access_token: string; expires_in: number }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  me: () => apiRequest<AuthUser>('/auth/me'),
  logout: () => apiRequest<null>('/auth/logout', { method: 'POST' }),
  refresh: () => apiRequest<{ user: Pick<AuthUser, 'role'> & { user_id: number } }>('/auth/refresh', { method: 'POST' }),
}

// ==================== PASIEN API ====================
export const pasienApi = {
  list: (params: { page?: number; limit?: number; search?: string }) =>
    apiRequest<Paginated<Pasien>>(`/pasien${toQuery(params)}`),
  get: (id: number) => apiRequest<Pasien>(`/pasien/${id}`),
  create: (data: CreatePasienRequest) =>
    apiRequest<Pasien>('/pasien', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<CreatePasienRequest>) =>
    apiRequest<Pasien>(`/pasien/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => apiRequest<null>(`/pasien/${id}`, { method: 'DELETE' }),
}

// ==================== REKAM MEDIS API ====================
export const rekamMedisApi = {
  list: (params: { page?: number; limit?: number; pasien_id?: number; search?: string }) =>
    apiRequest<Paginated<RekamMedis>>(`/rekam-medis${toQuery(params)}`),
  get: (id: number) => apiRequest<RekamMedis>(`/rekam-medis/${id}`),
  create: (data: CreateRekamMedisRequest) =>
    apiRequest<RekamMedis>('/rekam-medis', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: UpdateRekamMedisRequest) =>
    apiRequest<RekamMedis>(`/rekam-medis/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => apiRequest<null>(`/rekam-medis/${id}`, { method: 'DELETE' }),
  addDiagnosis: (id: number, data: AddDiagnosisRequest) =>
    apiRequest<DiagnosisItem>(`/rekam-medis/${id}/diagnosis`, { method: 'POST', body: JSON.stringify(data) }),
  addTindakan: (id: number, data: AddTindakanRequest) =>
    apiRequest<TindakanItem>(`/rekam-medis/${id}/tindakan`, { method: 'POST', body: JSON.stringify(data) }),
  print: (id: number) => apiRequest<{ pdf_base64: string }>(`/rekam-medis/${id}/print`),
}

// ==================== KLAIM API ====================
export const klaimApi = {
  list: (params: { page?: number; limit?: number; status?: string }) =>
    apiRequest<Paginated<Klaim>>(`/klaim${toQuery(params)}`),
  get: (id: number) => apiRequest<Klaim>(`/klaim/${id}`),
  create: (data: CreateKlaimRequest) =>
    apiRequest<Klaim>('/klaim', { method: 'POST', body: JSON.stringify(data) }),
  updateStatus: (id: number, data: UpdateStatusKlaimRequest) =>
    apiRequest<Klaim>(`/klaim/${id}/status`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id: number) => apiRequest<null>(`/klaim/${id}`, { method: 'DELETE' }),
}

// ==================== MASTER API ====================
export const masterApi = {
  // Dokter (users with role dokter)
  dokter: {
    list: (params: { page?: number; limit?: number; search?: string }) =>
      apiRequest<Paginated<Dokter>>(`/master/dokter${toQuery(params)}`),
  },
  // ICD-10
  icd10: {
    list: (params: { page?: number; limit?: number; search?: string }) =>
      apiRequest<Paginated<ICD10>>(`/master/icd10${toQuery(params)}`),
    search: (q: string, limit = 10) =>
      apiRequest<ICD10[]>(`/master/icd10/search${toQuery({ q, limit })}`),
    get: (kode: string) => apiRequest<ICD10>(`/master/icd10/${kode}`),
    create: (data: { kode_icd10: string; nama_diagnosis: string; kategori?: string | null }) =>
      apiRequest<ICD10>('/master/icd10', { method: 'POST', body: JSON.stringify(data) }),
    update: (kode: string, data: { nama_diagnosis: string; kategori?: string | null }) =>
      apiRequest<ICD10>(`/master/icd10/${kode}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (kode: string) => apiRequest<null>(`/master/icd10/${kode}`, { method: 'DELETE' }),
  },
  // ICD-9 CM (Tindakan)
  icd9: {
    list: (params: { page?: number; limit?: number; search?: string }) =>
      apiRequest<Paginated<ICD9>>(`/master/icd9${toQuery(params)}`),
    search: (q: string, limit = 10) =>
      apiRequest<ICD9[]>(`/master/icd9/search${toQuery({ q, limit })}`),
    get: (kode: string) => apiRequest<ICD9>(`/master/icd9/${kode}`),
    create: (data: { kode_tindakan: string; nama_tindakan: string; tarif_standar: number }) =>
      apiRequest<ICD9>('/master/icd9', { method: 'POST', body: JSON.stringify(data) }),
    update: (kode: string, data: { nama_tindakan: string; tarif_standar: number }) =>
      apiRequest<ICD9>(`/master/icd9/${kode}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (kode: string) => apiRequest<null>(`/master/icd9/${kode}`, { method: 'DELETE' }),
  },
  // CBGs
  cbgs: {
    list: (params: { page?: number; limit?: number; search?: string }) =>
      apiRequest<Paginated<CBGS>>(`/master/cbgs${toQuery(params)}`),
    get: (kode: string) => apiRequest<CBGS>(`/master/cbgs/${kode}`),
    create: (data: { kode_cbgs: string; deskripsi: string; tarif: number }) =>
      apiRequest<CBGS>('/master/cbgs', { method: 'POST', body: JSON.stringify(data) }),
    update: (kode: string, data: { deskripsi: string; tarif: number }) =>
      apiRequest<CBGS>(`/master/cbgs/${kode}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (kode: string) => apiRequest<null>(`/master/cbgs/${kode}`, { method: 'DELETE' }),
  },
  // Roles
  roles: {
    list: () => apiRequest<Role[]>('/master/roles'),
    create: (data: { nama_role: string; deskripsi?: string }) =>
      apiRequest<Role>('/master/roles', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: { nama_role: string; deskripsi?: string }) =>
      apiRequest<Role>(`/master/roles/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: number) => apiRequest<null>(`/master/roles/${id}`, { method: 'DELETE' }),
  },
  // Units (Ruangan)
  units: {
    list: () => apiRequest<Unit[]>('/master/units'),
    create: (data: { nama_unit: string }) =>
      apiRequest<Unit>('/master/units', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: { nama_unit: string }) =>
      apiRequest<Unit>(`/master/units/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: number) => apiRequest<null>(`/master/units/${id}`, { method: 'DELETE' }),
  },
}

// ==================== DASHBOARD API ====================
export const dashboardApi = {
  stats: () => apiRequest<DashboardStats>('/dashboard/stats'),
  aktivitasTerbaru: (limit = 10) =>
    apiRequest<AuditLog[]>(`/dashboard/aktivitas-terbaru${toQuery({ limit })}`),
}

// ==================== ANALYTICS API ====================
// Note: Backend only has /analytics/export-klaim, not the individual endpoints from integration guide
// These may return 404 if not implemented in backend
export const analyticsApi = {
  exportKlaim: () => apiRequest<Blob>('/analytics/export-klaim', { method: 'GET' }),
  // The following are from integration guide but may not exist in backend:
  klaimBulanan: () => apiRequest<AnalyticsKlaimBulanan>('/analytics/klaim-bulanan'),
  klaimStatus: () => apiRequest<AnalyticsKlaimStatus>('/analytics/klaim-status'),
  pasienPerBulan: () => apiRequest<AnalyticsPasienPerBulan>('/analytics/pasien-per-bulan'),
  topDiagnosis: () => apiRequest<AnalyticsTopDiagnosis>('/analytics/top-diagnosis'),
  topTindakan: () => apiRequest<AnalyticsTopTindakan>('/analytics/top-tindakan'),
  revenue: () => apiRequest<AnalyticsRevenue>('/analytics/revenue'),
}

// ==================== ADMIN API ====================
export const adminApi = {
  users: (params: { page?: number; limit?: number; search?: string; role?: string }) =>
    apiRequest<Paginated<AdminUser>>(`/admin/users${toQuery(params)}`),
  createUser: (data: { username: string; password: string; nama: string; role: string; id_unit: number }) =>
    apiRequest<AdminUser>('/admin/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id: number, data: { nama?: string; role?: string; id_unit?: number; password?: string }) =>
    apiRequest<AdminUser>(`/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteUser: (id: number) => apiRequest<null>(`/admin/users/${id}`, { method: 'DELETE' }),
  auditTrail: (params: { page?: number; limit?: number; aktivitas?: string; user_id?: number; dari?: string; sampai?: string }) =>
    apiRequest<Paginated<AuditLog>>(`/admin/audit-trail${toQuery(params)}`),
  submissions: (params: { page?: number; limit?: number }) =>
    apiRequest<Paginated<unknown>>(`/admin/submissions${toQuery(params)}`),
}

// Backward compatibility aliases for existing App.vue imports
export const patientApi = pasienApi
export const claimApi = klaimApi
export const recordApi = rekamMedisApi