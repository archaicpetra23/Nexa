import { defineStore } from 'pinia'
import { authApi } from '../api/nexa'
import { ApiError } from '../api/client'
import type { AuthUser } from '../api/types'

const roleLabels: Record<string, string> = {
  admin_ti: 'Administrator TI',
  petugas_rm: 'Petugas Rekam Medis',
  dokter_dpjp: 'Dokter DPJP',
  perawat: 'Perawat',
  petugas_casemix: 'Petugas Casemix',
  keuangan: 'Keuangan',
  manajemen: 'Manajemen',
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as AuthUser | null,
    initialized: false,
    loading: false,
    error: '',
  }),
  getters: {
    isAuthenticated: (state) => Boolean(state.user),
    isAdmin: (state) => state.user?.role === 'admin_ti',
    roleLabel: (state) => roleLabels[state.user?.role || ''] || state.user?.role || '',
    initials: (state) => state.user?.nama.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'NX',
  },
  actions: {
    async initialize() {
      try {
        this.user = await authApi.me()
      } catch {
        this.user = null
      } finally {
        this.initialized = true
      }
    },
    async login(username: string, password: string) {
      this.loading = true
      this.error = ''
      try {
        const result = await authApi.login(username, password)
        this.user = result.user
      } catch (error) {
        this.error = error instanceof ApiError ? error.message : 'Login gagal. Periksa koneksi ke backend.'
        throw error
      } finally {
        this.loading = false
      }
    },
    async logout() {
      try {
        await authApi.logout()
      } finally {
        this.user = null
      }
    },
  },
})
