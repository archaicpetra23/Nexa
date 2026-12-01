<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useAppStore } from '../stores/app'
import Button from 'primevue/button'

const auth = useAuthStore()
const router = useRouter()
const appStore = useAppStore()

const allNav = [
  { id: 'dashboard', label: 'Dashboard', icon: 'pi-th-large' },
  { id: 'admin', label: 'Admin Panel', icon: 'pi-shield' },
  { id: 'pasien', label: 'Data Pasien', icon: 'pi-users' },
  { id: 'rekam-medis', label: 'Rekam Medis', icon: 'pi-file' },
  { id: 'klaim', label: 'Klaim Casemix', icon: 'pi-credit-card' },
  { id: 'laporan', label: 'Laporan & Analitik', icon: 'pi-chart-line' },
]
const nav = computed(() => allNav.filter((item) => item.id !== 'admin' || auth.isAdmin))

async function logout() {
  await auth.logout()
  appStore.menuOpen = false
  router.push('/login')
}
</script>

<template>
  <div class="app-shell min-h-screen">
    <button v-if="appStore.menuOpen" class="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" aria-label="Tutup menu" @click="appStore.menuOpen = false" />
    <aside class="sidebar" :class="appStore.menuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'">
      <div class="flex h-20 items-center justify-between px-6">
        <button class="flex items-center gap-3" @click="appStore.navigate('dashboard')">
          <span class="logo-box"><i class="pi pi-heart-fill" /></span>
          <span class="text-xl font-semibold tracking-[-0.02em] text-white">Nexa</span>
        </button>
        <Button icon="pi pi-times" text rounded class="lg:hidden" aria-label="Tutup menu" @click="appStore.menuOpen = false" />
      </div>
      <nav class="flex-1 px-3 pt-4">
        <p class="nav-label">MENU UTAMA</p>
        <div class="mt-2 space-y-1">
          <button v-for="item in nav" :key="item.id" class="nav-item" :class="{ active: appStore.activePage === item.id }" @click="appStore.navigate(item.id)">
            <i class="pi" :class="item.icon" /><span>{{ item.label }}</span>
          </button>
        </div>
        <p class="nav-label mt-8">SISTEM</p>
        <button class="nav-item mt-2" :class="{ active: appStore.activePage === 'settings' }" @click="appStore.navigate('settings')">
          <i class="pi pi-cog" /><span>Pengaturan</span>
        </button>
      </nav>
      <div class="secure-card"><i class="pi pi-shield" /><div><strong>Akses terlindungi</strong><span>Sesi terenkripsi & tercatat</span></div></div>
      <div class="sidebar-user">
        <div class="flex items-center gap-3 px-2">
          <div class="avatar">{{ auth.initials }}</div>
          <div class="min-w-0 flex-1"><p class="truncate text-sm font-semibold text-slate-800">{{ auth.user?.nama_lengkap }}</p><p class="truncate text-xs text-slate-500">{{ auth.roleLabel }}</p></div>
          <Button icon="pi pi-sign-out" text rounded aria-label="Keluar" @click="logout" />
        </div>
      </div>
    </aside>

    <div class="lg:pl-[224px]">
      <header class="topbar">
        <Button icon="pi pi-bars" text rounded class="lg:hidden" aria-label="Buka menu" @click="appStore.menuOpen = true" />
        <div class="breadcrumb"><span>Nexa</span><i class="pi pi-angle-right" /><strong>{{ appStore.activePage === 'dashboard' ? 'Dashboard' : appStore.activePage }}</strong></div>
        <div class="ml-auto flex items-center gap-2">
          <Button icon="pi pi-bell" text rounded aria-label="Notifikasi" />
          <span class="hidden h-7 w-px bg-slate-200 sm:block" />
          <div class="hidden items-center gap-3 sm:flex"><div class="avatar small">{{ auth.initials }}</div><div><p class="text-[13px] font-semibold leading-tight text-slate-800">{{ auth.user?.nama_lengkap }}</p><p class="text-[11px] text-slate-500">{{ auth.roleLabel }}</p></div></div>
        </div>
      </header>

      <main class="app-content">
        <RouterView />
      </main>
    </div>
  </div>
</template>