<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Tag from 'primevue/tag'
import { useAppStore } from './stores/app'
import { useAuthStore } from './stores/auth'
import { adminApi, claimApi, dashboardApi, patientApi, recordApi } from './api/nexa'
import { ApiError } from './api/client'
import type { AdminUser, Claim, DashboardStats, MedicalRecord, Patient } from './api/types'
import LoginView from './components/LoginView.vue'

const store = useAppStore()
const auth = useAuthStore()
const loading = ref(false)
const dataError = ref('')
const patientRows = ref<Patient[]>([])
const claimRows = ref<Claim[]>([])
const recordRows = ref<MedicalRecord[]>([])
const userRows = ref<AdminUser[]>([])
const patientTotal = ref(0)
const claimTotal = ref(0)
const userTotal = ref(0)
const stats = ref<DashboardStats>({
  total_pasien: 0, total_klaim: 0, klaim_pending: 0, klaim_disetujui: 0,
  klaim_ditolak: 0, klaim_draft: 0, total_nominal_disetujui: 0, top_diagnosis: [],
})

const allNav = [
  { id: 'dashboard', label: 'Dashboard', icon: 'pi-th-large' },
  { id: 'admin', label: 'Admin Panel', icon: 'pi-shield' },
  { id: 'pasien', label: 'Data Pasien', icon: 'pi-users' },
  { id: 'rekam', label: 'Rekam Medis', icon: 'pi-file' },
  { id: 'klaim', label: 'Klaim Casemix', icon: 'pi-credit-card', count: 8 },
  { id: 'laporan', label: 'Laporan & Analitik', icon: 'pi-chart-line' },
]
const nav = computed(() => allNav.filter((item) => item.id !== 'admin' || auth.isAdmin))

const pageInfo: Record<string, { title: string; desc: string }> = {
  dashboard: { title: 'Dashboard', desc: 'Berikut ringkasan operasional rumah sakit hari ini.' },
  admin: { title: 'Admin Panel', desc: 'Kelola pengguna, role, unit kerja, dan audit aktivitas sistem.' },
  pasien: { title: 'Data Pasien', desc: 'Kelola identitas dan informasi kepesertaan pasien.' },
  rekam: { title: 'Rekam Medis', desc: 'Pantau kunjungan, diagnosis, dan tindakan medis pasien.' },
  klaim: { title: 'Klaim Casemix', desc: 'Kelola proses verifikasi dan status klaim BPJS.' },
  laporan: { title: 'Laporan & Analitik', desc: 'Pantau performa klinis dan keuangan rumah sakit.' },
  settings: { title: 'Pengaturan', desc: 'Kelola preferensi dan konfigurasi sistem.' },
}

const bars = [44, 57, 50, 68, 62, 78, 70, 86, 81, 92, 84, 96]
const months = ['Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun']
const info = computed(() => pageInfo[store.activePage] ?? pageInfo.dashboard)
const formatDate = (value: string) => new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value))
const formatCurrency = (value: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value)
const age = (birthDate: string) => Math.max(0, new Date().getFullYear() - new Date(birthDate).getFullYear())
const titleCase = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)
const patients = computed(() => patientRows.value.map((patient) => ({
  id: `PSN-${String(patient.id_pasien).padStart(5, '0')}`, name: patient.nama, nik: patient.nik,
  bpjs: patient.no_bpjs || '—', age: `${age(patient.tanggal_lahir)} th`,
  gender: patient.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan', visit: formatDate(patient.updated_at),
})))
const claims = computed(() => claimRows.value.map((claim) => ({
  id: `KLM-${String(claim.id_klaim).padStart(5, '0')}`,
  patient: claim.rekam_medis?.pasien?.nama || `Pasien #${claim.rekam_medis?.id_pasien || '—'}`,
  rm: `RM-${String(claim.id_rekam).padStart(6, '0')}`, cbg: claim.kode_cbgs,
  value: formatCurrency(claim.nominal_klaim), status: titleCase(claim.status_klaim), date: formatDate(claim.tanggal_klaim),
})))
const records = computed(() => recordRows.value.map((record) => [
  `RM-${String(record.id_rekam).padStart(6, '0')}`, record.pasien?.nama || `Pasien #${record.id_pasien}`,
  record.jenis_perawatan === 'rawat_inap' ? 'Rawat Inap' : 'Rawat Jalan', record.keluhan,
  record.dokter?.nama || `Dokter #${record.id_dokter}`, formatDate(record.tanggal_kunjungan),
]))
const users = computed(() => userRows.value.map((user) => ({
  id: `USR-${String(user.id_user).padStart(3, '0')}`, name: user.nama, username: user.username,
  role: user.role, unit: user.unit_nama || '—', status: 'Aktif', lastLogin: formatDate(user.created_at),
})))
const filteredPatients = patients
const filteredClaims = claims
const filteredUsers = users
const statCards = computed(() => [
  ['pi-users', 'Total Pasien', stats.value.total_pasien.toLocaleString('id-ID'), 'Data aktif', 'seluruh pasien', 'primary'],
  ['pi-file', 'Total Klaim', stats.value.total_klaim.toLocaleString('id-ID'), `${stats.value.klaim_draft} draft`, 'perlu dilengkapi', 'primary'],
  ['pi-clock', 'Klaim Perlu Tindakan', stats.value.klaim_pending.toLocaleString('id-ID'), `${stats.value.klaim_pending} pending`, 'perlu ditinjau', 'primary'],
  ['pi-wallet', 'Klaim Disetujui', formatCurrency(stats.value.total_nominal_disetujui), `${stats.value.klaim_disetujui} klaim`, 'telah disetujui', 'primary'],
])
const statusRows = computed(() => {
  const total = stats.value.total_klaim || 1
  return [
    ['Disetujui', `${Math.round(stats.value.klaim_disetujui / total * 100)}%`, 'bg-emerald-500'],
    ['Pending', `${Math.round(stats.value.klaim_pending / total * 100)}%`, 'bg-amber-400'],
    ['Draft', `${Math.round(stats.value.klaim_draft / total * 100)}%`, 'bg-slate-400'],
    ['Ditolak', `${Math.round(stats.value.klaim_ditolak / total * 100)}%`, 'bg-rose-500'],
  ]
})
const statusSeverity = (status: string) => status === 'Disetujui' ? 'success' : status === 'Pending' ? 'warn' : status === 'Ditolak' ? 'danger' : 'info'
const statusIcon = (status: string) => status === 'Disetujui' ? 'pi pi-check-circle' : status === 'Pending' ? 'pi pi-clock' : status === 'Ditolak' ? 'pi pi-times-circle' : 'pi pi-file'

async function loadPage() {
  if (!auth.isAuthenticated) return
  loading.value = true
  dataError.value = ''
  try {
    if (store.activePage === 'admin' && auth.isAdmin) {
      const data = await adminApi.users({ page: 1, limit: 20, search: store.adminQuery })
      userRows.value = data.items
      userTotal.value = data.total
    } else if (store.activePage === 'pasien') {
      const data = await patientApi.list({ page: 1, limit: 20, search: store.patientQuery })
      patientRows.value = data.items
      patientTotal.value = data.total
    } else if (store.activePage === 'klaim') {
      const data = await claimApi.list({ page: 1, limit: 20, status: store.claimFilter === 'Semua' ? '' : store.claimFilter.toLowerCase() })
      claimRows.value = data.items
      claimTotal.value = data.total
    } else if (store.activePage === 'rekam') {
      recordRows.value = (await recordApi.list({ page: 1, limit: 20 })).items
    } else if (store.activePage === 'dashboard') {
      const [dashboard, recentClaims] = await Promise.all([dashboardApi.stats(), claimApi.list({ page: 1, limit: 4 })])
      stats.value = dashboard
      claimRows.value = recentClaims.items
    }
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      auth.user = null
      return
    }
    dataError.value = error instanceof Error ? error.message : 'Gagal memuat data'
  } finally {
    loading.value = false
  }
}

async function onLogin() {
  store.activePage = auth.isAdmin ? 'admin' : 'dashboard'
  await loadPage()
}

async function logout() {
  await auth.logout()
  store.menuOpen = false
}

onMounted(async () => {
  await auth.initialize()
  if (auth.isAuthenticated) {
    if (!auth.isAdmin && store.activePage === 'admin') store.activePage = 'dashboard'
    await loadPage()
  }
})

watch(() => store.activePage, loadPage)
watch(() => store.claimFilter, () => { if (store.activePage === 'klaim') loadPage() })
let searchTimer: ReturnType<typeof setTimeout>
watch(() => [store.patientQuery, store.adminQuery], () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(loadPage, 300)
})
</script>

<template>
  <div v-if="!auth.initialized" class="bootstrap-screen"><i class="pi pi-spin pi-spinner" /><span>Memeriksa sesi Nexa...</span></div>
  <LoginView v-else-if="!auth.isAuthenticated" @success="onLogin" />
  <div v-else class="app-shell min-h-screen">
    <button v-if="store.menuOpen" class="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" aria-label="Tutup menu" @click="store.menuOpen = false" />
    <aside class="sidebar" :class="store.menuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'">
      <div class="flex h-20 items-center justify-between px-6">
        <button class="flex items-center gap-3" @click="store.navigate('dashboard')">
          <span class="logo-box"><i class="pi pi-heart-fill" /></span>
          <span class="text-xl font-semibold tracking-[-0.02em] text-white">Nexa</span>
        </button>
        <Button icon="pi pi-times" text rounded class="lg:hidden" aria-label="Tutup menu" @click="store.menuOpen = false" />
      </div>
      <nav class="flex-1 px-3 pt-4">
        <p class="nav-label">MENU UTAMA</p>
        <div class="mt-2 space-y-1">
          <button v-for="item in nav" :key="item.id" class="nav-item" :class="{ active: store.activePage === item.id }" @click="store.navigate(item.id)">
            <i class="pi" :class="item.icon" /><span>{{ item.label }}</span><b v-if="item.count">{{ item.count }}</b>
          </button>
        </div>
        <p class="nav-label mt-8">SISTEM</p>
        <button class="nav-item mt-2" :class="{ active: store.activePage === 'settings' }" @click="store.navigate('settings')">
          <i class="pi pi-cog" /><span>Pengaturan</span>
        </button>
      </nav>
      <div class="secure-card"><i class="pi pi-shield" /><div><strong>Akses terlindungi</strong><span>Sesi terenkripsi & tercatat</span></div></div>
      <div class="sidebar-user">
        <div class="flex items-center gap-3 px-2">
          <div class="avatar">{{ auth.initials }}</div>
          <div class="min-w-0 flex-1"><p class="truncate text-sm font-semibold text-slate-800">{{ auth.user?.nama }}</p><p class="truncate text-xs text-slate-500">{{ auth.roleLabel }}</p></div>
          <Button icon="pi pi-sign-out" text rounded aria-label="Keluar" @click="logout" />
        </div>
      </div>
    </aside>

    <div class="lg:pl-[224px]">
      <header class="topbar">
        <Button icon="pi pi-bars" text rounded class="lg:hidden" aria-label="Buka menu" @click="store.menuOpen = true" />
        <div class="breadcrumb"><span>Nexa</span><i class="pi pi-angle-right" /><strong>{{ info.title.replace('Selamat datang, Andini', 'Dashboard') }}</strong></div>
        <div class="ml-auto flex items-center gap-2">
          <Button icon="pi pi-bell" text rounded aria-label="Notifikasi" />
          <span class="hidden h-7 w-px bg-slate-200 sm:block" />
          <div class="hidden items-center gap-3 sm:flex"><div class="avatar small">{{ auth.initials }}</div><div><p class="text-[13px] font-semibold leading-tight text-slate-800">{{ auth.user?.nama }}</p><p class="text-[11px] text-slate-500">{{ auth.roleLabel }}</p></div></div>
        </div>
      </header>

      <main class="app-content">
        <div class="mb-7 flex items-end justify-between gap-4">
          <div><p class="eyebrow"><i class="pi pi-briefcase" /> Nexa Casemix</p><h1>{{ info.title }}</h1><p class="mt-1 text-sm text-slate-500">{{ info.desc }}</p></div>
          <div class="hidden items-center gap-2 text-xs text-slate-500 md:flex"><i class="pi pi-calendar" /> Sabtu, 14 Juni 2025</div>
        </div>
        <div v-if="dataError" class="data-message error"><i class="pi pi-exclamation-circle" /><div><strong>Data belum dapat dimuat</strong><span>{{ dataError }}</span></div><Button label="Coba lagi" icon="pi pi-refresh" text @click="loadPage" /></div>
        <div v-else-if="loading" class="data-message"><i class="pi pi-spin pi-spinner" /><span>Memuat data dari server...</span></div>

        <section v-if="store.activePage === 'admin' && auth.isAdmin" class="panel admin-panel">
          <div class="admin-hero">
            <div>
              <span class="context-label"><i class="pi pi-shield" /> Akses Administrator TI</span>
              <h2>Manajemen Sistem</h2>
              <p>Kelola akses staf, struktur unit, dan pantau aktivitas sensitif Nexa.</p>
            </div>
            <Button v-if="store.adminTab === 'Pengguna'" label="Tambah pengguna" icon="pi pi-plus" />
            <Button v-else-if="store.adminTab === 'Unit'" label="Tambah unit" icon="pi pi-plus" />
            <Button v-else-if="store.adminTab === 'Role'" label="Tambah role" icon="pi pi-plus" />
            <Button v-else label="Ekspor data" icon="pi pi-download" outlined />
          </div>
          <div class="admin-tabs" role="tablist" aria-label="Modul administrasi">
            <button v-for="tab in ['Pengguna','Klaim','Audit Trail','Unit','Role']" :key="tab" role="tab" :aria-selected="store.adminTab === tab" class="tab" :class="{ active: store.adminTab === tab }" @click="store.adminTab = tab">{{ tab }}</button>
          </div>
          <template v-if="store.adminTab === 'Pengguna'">
            <div class="section-heading"><div><h3>Daftar Pengguna</h3><p>Akun staf yang memiliki akses ke sistem Nexa</p></div><span><i class="pi pi-users" /> {{ filteredUsers.length }} pengguna</span></div>
            <div class="filter-bar">
              <span class="search-field"><i class="pi pi-search" /><InputText v-model="store.adminQuery" placeholder="Cari nama, username, role, atau unit..." /></span>
              <select aria-label="Filter role"><option>Semua role</option><option>Administrator TI</option><option>Dokter DPJP</option><option>Petugas Casemix</option><option>Petugas RM</option></select>
              <select aria-label="Filter status"><option>Semua status</option><option>Aktif</option><option>Nonaktif</option></select>
              <Button label="Ekspor" icon="pi pi-download" severity="secondary" outlined />
            </div>
            <div class="table-wrap">
              <table aria-label="Daftar pengguna sistem">
                <thead><tr><th scope="col">ID</th><th scope="col">Nama / Username</th><th scope="col">Role</th><th scope="col">Unit Kerja</th><th scope="col">Status</th><th scope="col">Terdaftar</th><th scope="col"><span class="sr-only">Aksi</span></th></tr></thead>
                <tbody><tr v-for="user in filteredUsers" :key="user.id"><td>{{ user.id }}</td><td><strong>{{ user.name }}</strong><span class="username">@{{ user.username }}</span></td><td>{{ user.role }}</td><td>{{ user.unit }}</td><td><span class="account-status" :class="{ inactive: user.status === 'Nonaktif' }"><i :class="user.status === 'Aktif' ? 'pi pi-check-circle' : 'pi pi-ban'" />{{ user.status }}</span></td><td>{{ user.lastLogin }}</td><td><div class="row-actions"><Button icon="pi pi-pencil" text rounded :aria-label="`Edit pengguna ${user.name}`" /><Button icon="pi pi-ellipsis-v" text rounded :aria-label="`Aksi lain untuk ${user.name}`" /></div></td></tr></tbody>
              </table>
              <div v-if="!filteredUsers.length" class="empty-state"><i class="pi pi-search" /><strong>Pengguna tidak ditemukan</strong><span>Ubah kata kunci atau filter untuk melihat hasil lain.</span></div>
            </div>
            <div class="table-footer"><span>Menampilkan {{ filteredUsers.length }} dari {{ userTotal }} pengguna</span><div><Button icon="pi pi-angle-left" text rounded aria-label="Halaman sebelumnya" disabled /><b>1</b><Button icon="pi pi-angle-right" text rounded aria-label="Halaman berikutnya" /></div></div>
          </template>
          <div v-else class="admin-placeholder"><i class="pi" :class="store.adminTab === 'Audit Trail' ? 'pi-history' : store.adminTab === 'Klaim' ? 'pi-credit-card' : 'pi-sitemap'" /><h3>Manajemen {{ store.adminTab }}</h3><p>Data {{ store.adminTab.toLowerCase() }} tersedia untuk akun dengan role Administrator TI.</p><Button label="Buka modul" icon="pi pi-arrow-right" icon-pos="right" outlined /></div>
        </section>

        <template v-else-if="store.activePage === 'dashboard'">
          <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <article v-for="stat in statCards" :key="stat[1]" class="panel stat-card">
              <div class="stat-icon" :class="stat[5]"><i class="pi" :class="stat[0]" /></div>
              <div class="mt-5 flex items-end justify-between gap-2"><div><p class="text-xs font-medium text-slate-500">{{ stat[1] }}</p><p class="mt-1 text-[28px] font-semibold tracking-[-0.03em] text-slate-900">{{ stat[2] }}</p></div><div class="stat-detail"><strong>{{ stat[3] }}</strong><br>{{ stat[4] }}</div></div>
            </article>
          </div>
          <div class="mt-5 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
            <section class="panel min-w-0">
              <div class="panel-head"><div><h2>Tren Klaim Bulanan</h2><p>Nilai klaim yang diajukan dan disetujui</p></div><Button label="12 Bulan" icon="pi pi-calendar" severity="secondary" outlined size="small" /></div>
              <div class="chart-legend"><span><i class="legend-primary" />Diajukan</span><span><i class="legend-secondary" />Disetujui</span></div>
              <div class="chart-area"><div class="chart-axis"><span>1,5 M</span><span>1,0 M</span><span>500 Jt</span><span>0</span></div><div class="chart-bars"><div v-for="(bar, index) in bars" :key="index" class="bar-column"><div class="bars"><i :style="{ height: `${bar}%` }" /><b :style="{ height: `${bar * .78}%` }" /></div><span>{{ months[index] }}</span></div></div></div>
            </section>
            <section class="panel">
              <div class="panel-head"><div><h2>Status Klaim</h2><p>Distribusi bulan Juni 2025</p></div><Button icon="pi pi-arrow-right" text rounded /></div>
              <div class="flex items-center justify-center gap-8 px-6 py-7"><div class="donut"><div><strong>{{ stats.total_klaim }}</strong><span>Total klaim</span></div></div><div class="space-y-4"><div v-for="status in statusRows" :key="status[0]" class="flex min-w-32 items-center gap-3"><i class="h-2.5 w-2.5 rounded-full" :class="status[2]" /><span class="flex-1 text-xs text-slate-600">{{ status[0] }}</span><b class="text-xs text-slate-800">{{ status[1] }}</b></div></div></div>
              <div class="mx-6 border-t border-slate-100 py-4 text-center"><button class="text-xs font-semibold text-blue-700" @click="store.navigate('klaim')">Lihat detail klaim →</button></div>
            </section>
          </div>
          <section class="panel mt-5 min-w-0">
            <div class="panel-head"><div><h2>Klaim Terbaru</h2><p>Pembaruan klaim dalam 24 jam terakhir</p></div><button class="link-button" @click="store.navigate('klaim')">Lihat semua <i class="pi pi-arrow-right" /></button></div>
            <div class="table-wrap"><table aria-label="Klaim terbaru"><thead><tr><th scope="col">ID Klaim</th><th scope="col">Pasien / No. RM</th><th scope="col">INA-CBG</th><th scope="col">Nominal</th><th scope="col">Status</th><th scope="col">Tanggal</th><th scope="col"><span class="sr-only">Aksi</span></th></tr></thead><tbody><tr v-for="claim in claims" :key="claim.id"><td class="font-semibold text-slate-800">{{ claim.id }}</td><td><p class="font-medium text-slate-800">{{ claim.patient }}</p><p class="mt-0.5 text-xs text-slate-400">{{ claim.rm }}</p></td><td><span class="code">{{ claim.cbg }}</span></td><td class="font-semibold text-slate-700">{{ claim.value }}</td><td><Tag :value="claim.status" :icon="statusIcon(claim.status)" :severity="statusSeverity(claim.status)" rounded /></td><td class="text-slate-500">{{ claim.date }}</td><td><Button icon="pi pi-angle-right" text rounded size="small" :aria-label="`Lihat klaim ${claim.id}`" /></td></tr></tbody></table></div>
          </section>
        </template>

        <section v-else-if="store.activePage === 'pasien'" class="panel">
          <div class="panel-head flex-wrap gap-3"><div><h2>Daftar Pasien</h2><p>{{ patientTotal }} pasien terdaftar</p></div><div class="ml-auto flex w-full gap-2 sm:w-auto"><span class="p-input-icon-left flex-1"><i class="pi pi-search" /><InputText v-model="store.patientQuery" placeholder="Cari NIK, BPJS, atau nama pasien..." class="w-full" size="small" /></span><Button label="Pasien baru" icon="pi pi-plus" size="small" /></div></div>
          <div class="table-wrap"><table aria-label="Daftar pasien"><thead><tr><th scope="col">ID Pasien</th><th scope="col">Nama Pasien</th><th scope="col">NIK</th><th scope="col">No. BPJS</th><th scope="col">Usia / JK</th><th scope="col">Kunjungan Terakhir</th><th scope="col"><span class="sr-only">Aksi</span></th></tr></thead><tbody><tr v-for="patient in filteredPatients" :key="patient.id"><td><span class="code">{{ patient.id }}</span></td><td class="font-semibold text-slate-800">{{ patient.name }}</td><td class="font-mono">{{ patient.nik }}</td><td class="font-mono">{{ patient.bpjs }}</td><td>{{ patient.age }}<p class="text-xs text-slate-400">{{ patient.gender }}</p></td><td>{{ patient.visit }}</td><td><Button icon="pi pi-angle-right" text rounded size="small" :aria-label="`Lihat pasien ${patient.name}`" /></td></tr></tbody></table></div>
          <div v-if="!filteredPatients.length" class="py-16 text-center text-sm text-slate-500">Pasien tidak ditemukan.</div>
        </section>

        <section v-else-if="store.activePage === 'klaim'" class="panel">
          <div class="panel-head"><div><h2>Daftar Klaim</h2><p>{{ claimTotal }} klaim pada periode berjalan</p></div><Button label="Klaim baru" icon="pi pi-plus" size="small" /></div>
          <div class="flex gap-1 overflow-x-auto border-b border-slate-100 px-4 sm:px-6" role="tablist" aria-label="Filter status klaim"><button v-for="filter in ['Semua','Draft','Pending','Disetujui','Ditolak']" :key="filter" role="tab" :aria-selected="store.claimFilter === filter" class="tab" :class="{ active: store.claimFilter === filter }" @click="store.claimFilter = filter">{{ filter }}<b v-if="filter === 'Pending'">8</b></button></div>
          <div class="table-wrap"><table aria-label="Daftar klaim"><thead><tr><th scope="col">ID Klaim</th><th scope="col">Pasien / No. RM</th><th scope="col">INA-CBG</th><th scope="col">Nominal</th><th scope="col">Status</th><th scope="col">Tanggal</th><th scope="col"><span class="sr-only">Aksi</span></th></tr></thead><tbody><tr v-for="claim in filteredClaims" :key="claim.id"><td class="font-mono font-semibold">{{ claim.id }}</td><td>{{ claim.patient }}<p class="font-mono text-xs text-slate-400">{{ claim.rm }}</p></td><td><span class="code">{{ claim.cbg }}</span></td><td>{{ claim.value }}</td><td><Tag :value="claim.status" :icon="statusIcon(claim.status)" :severity="statusSeverity(claim.status)" rounded /></td><td>{{ claim.date }}</td><td><Button icon="pi pi-angle-right" text rounded size="small" :aria-label="`Lihat klaim ${claim.id}`" /></td></tr></tbody></table></div>
        </section>

        <div v-else-if="store.activePage === 'rekam'" class="grid gap-4 lg:grid-cols-3">
          <article v-for="(record, index) in records" :key="record[0]" class="panel record-card"><div class="flex items-center justify-between"><span class="code">{{ record[0] }}</span><Tag :value="index === 0 ? 'Dalam perawatan' : 'Selesai'" :icon="index === 0 ? 'pi pi-clock' : 'pi pi-check-circle'" :severity="index === 0 ? 'warn' : 'success'" rounded /></div><h3>{{ record[1] }}</h3><p>{{ record[2] }} · {{ record[5] }}</p><div class="record-info"><span>Diagnosis utama</span><strong>{{ record[3] }}</strong></div><div class="record-info"><span>Dokter penanggung jawab</span><strong>{{ record[4] }}</strong></div><button class="link-button mt-5">Buka rekam medis <i class="pi pi-arrow-right" /></button></article>
        </div>

        <div v-else class="panel flex min-h-80 flex-col items-center justify-center text-center"><div class="stat-icon primary"><i class="pi" :class="store.activePage === 'laporan' ? 'pi-chart-line' : 'pi-cog'" /></div><h2 class="mt-4 text-lg font-semibold text-slate-800">{{ info.title }}</h2><p class="mt-1 max-w-md text-sm text-slate-500">Modul ini siap dihubungkan dengan endpoint backend Nexa sesuai hak akses pengguna.</p></div>
        <footer class="app-footer"><span>Nexa Casemix v1.1.0</span><span><i class="pi pi-lock" /> Akses aman & terenkripsi</span></footer>
      </main>
    </div>
  </div>
</template>
