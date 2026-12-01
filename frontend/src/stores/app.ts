import { defineStore } from 'pinia'

export const useAppStore = defineStore('app', {
  state: () => ({
    activePage: 'admin',
    menuOpen: false,
    claimFilter: 'Semua',
    patientQuery: '',
    adminTab: 'Pengguna',
    adminQuery: '',
  }),
  actions: {
    navigate(page: string) {
      this.activePage = page
      this.menuOpen = false
    },
  },
})
