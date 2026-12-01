import { ref } from 'vue'
import { dashboardApi, klaimApi } from '../api/nexa'
import type { DashboardStats, Klaim } from '../api/types'

export function useDashboard() {
  const stats = ref<DashboardStats>({
    total_pasien: 0,
    total_klaim: 0,
    klaim_pending: 0,
    klaim_disetujui: 0,
    klaim_ditolak: 0,
    klaim_draft: 0,
    total_nominal_disetujui: 0,
    top_diagnosis: [],
    top_tindakan: [],
    revenue: [],
    pasien_per_bulan: [],
  })
  const loading = ref(false)
  const recentClaims = ref<Klaim[]>([])
  const claimsLoading = ref(false)

  async function fetchStats() {
    loading.value = true
    try {
      stats.value = await dashboardApi.stats()
    } catch (error) {
      throw error
    } finally {
      loading.value = false
    }
  }

  async function fetchRecentClaims(limit = 5) {
    claimsLoading.value = true
    try {
      const result = await klaimApi.list({ page: 1, limit })
      recentClaims.value = result.items
    } catch (error) {
      recentClaims.value = []
      throw error
    } finally {
      claimsLoading.value = false
    }
  }

  return {
    stats,
    loading,
    recentClaims,
    claimsLoading,
    fetchStats,
    fetchRecentClaims,
  }
}
