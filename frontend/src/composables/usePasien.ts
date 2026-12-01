import { ref } from 'vue'
import { pasienApi } from '../api/nexa'
import type { Pasien, CreatePasienRequest } from '../api/types'

export function usePasien() {
  const rows = ref<Pasien[]>([])
  const loading = ref(false)
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const search = ref('')

  async function fetchPasien() {
    loading.value = true
    try {
      const params: { page: number; limit: number; search?: string } = {
        page: page.value,
        limit: limit.value,
      }
      if (search.value) {
        params.search = search.value
      }
      const result = await pasienApi.list(params)
      rows.value = result.items
      total.value = result.total
    } catch (error) {
      rows.value = []
      total.value = 0
      throw error
    } finally {
      loading.value = false
    }
  }

  async function createPasien(data: CreatePasienRequest) {
    return await pasienApi.create(data)
  }

  async function updatePasien(id: number, data: Partial<CreatePasienRequest>) {
    return await pasienApi.update(id, data)
  }

  async function deletePasien(id: number) {
    return await pasienApi.delete(id)
  }

  return {
    rows,
    loading,
    total,
    page,
    limit,
    search,
    fetchPasien,
    createPasien,
    updatePasien,
    deletePasien,
  }
}
