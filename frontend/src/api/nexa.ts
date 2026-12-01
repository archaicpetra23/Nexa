import { apiRequest, toQuery } from './client'
import type { AdminUser, AuthUser, Claim, DashboardStats, MedicalRecord, Paginated, Patient } from './types'

export const authApi = {
  login: (username: string, password: string) =>
    apiRequest<{ user: AuthUser }>('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  me: () => apiRequest<AuthUser>('/auth/me'),
  logout: () => apiRequest<null>('/auth/logout', { method: 'POST' }),
  refresh: () => apiRequest<{ user: Pick<AuthUser, 'role'> & { user_id: number } }>('/auth/refresh', { method: 'POST' }),
}

export const dashboardApi = {
  stats: () => apiRequest<DashboardStats>('/dashboard/stats'),
}

export const adminApi = {
  users: (params: { page?: number; limit?: number; search?: string; role?: string }) =>
    apiRequest<Paginated<AdminUser>>(`/admin/users${toQuery(params)}`),
  auditTrail: (params: { page?: number; limit?: number; aktivitas?: string }) =>
    apiRequest<Paginated<unknown>>(`/admin/audit-trail${toQuery(params)}`),
}

export const patientApi = {
  list: (params: { page?: number; limit?: number; search?: string }) =>
    apiRequest<Paginated<Patient>>(`/pasien${toQuery(params)}`),
}

export const claimApi = {
  list: (params: { page?: number; limit?: number; status?: string }) =>
    apiRequest<Paginated<Claim>>(`/klaim${toQuery(params)}`),
}

export const recordApi = {
  list: (params: { page?: number; limit?: number; pasien_id?: number }) =>
    apiRequest<Paginated<MedicalRecord>>(`/rekam-medis${toQuery(params)}`),
}
