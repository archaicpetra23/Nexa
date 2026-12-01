<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useAuthStore } from '../stores/auth'
import { adminApi } from '../api/nexa'
import { useRouter } from 'vue-router'
import DefaultLayout from '../layouts/DefaultLayout.vue'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import DatePicker from 'primevue/datepicker'
import Button from 'primevue/button'
import Toast from 'primevue/toast'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'

import StatusBadge from '../components/StatusBadge.vue'
import ModernTable from '../components/ModernTable.vue'
import DeleteConfirm from '../components/DeleteConfirm.vue'
import FormModal from '../components/FormModal.vue'
import { formatRupiah, formatTanggal, formatTanggalSingkat, formatTanggalWaktu, formatDateForAPI } from '../utils/format.js'

const authStore = useAuthStore()
const router = useRouter()
const toast = useToast()

const tabs = [
  { key: 'users', label: 'Pengguna' },
  { key: 'audit', label: 'Audit Trail' },
]
const activeTab = ref('users')
const loading = ref(true)

// Users
const users = ref([])
const usersTotal = ref(0)
const usersLoading = ref(false)
const userSearch = ref('')
const userRoleFilter = ref(null)
const roleFilterOptions = computed(() => [
  { label: 'Semua Role', value: null },
  { label: 'admin_ti', value: 'admin_ti' },
  { label: 'dokter', value: 'dokter' },
  { label: 'petugas_klaim', value: 'petugas_klaim' },
  { label: 'admin_rs', value: 'admin_rs' },
])
const showUserModal = ref(false)
const editingUser = ref(null)
const userSaving = ref(false)
const userPage = ref(1)
const userRows = ref(10)
let userSearchTimeout = null

const userForm = ref({
  username: '',
  password: '',
  nama: '',
  role: 'dokter',
  id_unit: 1,
  profesi: '',
  spesialisasi: '',
  no_str: '',
})

// Audit Trail
const auditTrail = ref([])
const auditTotal = ref(0)
const auditLoading = ref(false)
const auditUserFilter = ref(null)
const auditActivityFilter = ref('')
const auditDateFrom = ref(null)
const auditDateTo = ref(null)
const auditUserOptions = computed(() => [
  { label: 'Semua User', value: null },
])
const auditActivityOptions = [
  { label: 'Semua Aktivitas', value: '' },
  { label: 'INSERT', value: 'INSERT' },
  { label: 'UPDATE', value: 'UPDATE' },
  { label: 'DELETE', value: 'DELETE' },
  { label: 'LOGIN', value: 'LOGIN' },
  { label: 'LOGOUT', value: 'LOGOUT' },
]
const auditPage = ref(1)
const auditRows = ref(20)

// Delete Confirm
const showDeleteConfirm = ref(false)
const deleteConfirmTitle = ref('Konfirmasi Hapus')
const deleteConfirmMessage = ref('')
const deleteTarget = ref(null)
const deleteType = ref('')

// Watch activeTab to fetch data
watch(activeTab, async (newTab) => {
  switch (newTab) {
    case 'users':
      if (users.value.length === 0) await fetchUsers()
      break
    case 'audit':
      if (auditTrail.value.length === 0) await fetchAuditTrail()
      break
  }
})

watch([auditDateFrom, auditDateTo], resetAuditPage)

// Initial load
onMounted(async () => {
  await fetchUsers()
  loading.value = false
})

// ============ Users ============
async function fetchUsers() {
  usersLoading.value = true
  try {
    const params = { page: userPage.value, limit: userRows.value }
    if (userSearch.value) params.search = userSearch.value
    if (userRoleFilter.value) params.role = userRoleFilter.value
    const res = await adminApi.users(params)
    if (res.success) {
      users.value = res.items
      usersTotal.value = res.total
    }
  } catch (e) {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal memuat data pengguna', life: 3000 })
  } finally {
    usersLoading.value = false
  }
}

function debouncedFetchUsers() {
  clearTimeout(userSearchTimeout)
  userSearchTimeout = setTimeout(resetUserPage, 300)
}

function onUserPageChange(event) {
  userPage.value = event.page + 1
  userRows.value = event.rows
  fetchUsers()
}

function resetUserPage() {
  userPage.value = 1
  fetchUsers()
}

function openUserModal() {
  editingUser.value = null
  userForm.value = {
    username: '',
    password: '',
    nama: '',
    role: 'dokter',
    id_unit: 1,
    profesi: '',
    spesialisasi: '',
    no_str: '',
  }
  showUserModal.value = true
}

function editUser(user) {
  editingUser.value = { ...user }
  userForm.value = {
    username: user.username,
    password: '',
    nama: user.nama,
    role: user.role,
    id_unit: user.id_unit,
    profesi: user.profesi || '',
    spesialisasi: user.spesialisasi || '',
    no_str: user.no_str || '',
  }
  showUserModal.value = true
}

async function saveUser() {
  userSaving.value = true
  try {
    let res
    if (editingUser.value) {
      const updatePayload = {
        nama: userForm.value.nama,
        role: userForm.value.role,
        id_unit: userForm.value.id_unit,
        profesi: userForm.value.profesi,
        spesialisasi: userForm.value.spesialisasi,
        no_str: userForm.value.no_str,
      }
      if (userForm.value.password) {
        updatePayload.password = userForm.value.password
      }
      res = await adminApi.updateUser(editingUser.value.id_user, updatePayload)
    } else {
      const createPayload = {
        username: userForm.value.username,
        password: userForm.value.password,
        nama: userForm.value.nama,
        role: userForm.value.role,
        id_unit: userForm.value.id_unit,
      }
      res = await adminApi.createUser(createPayload)
    }
    if (res.success) {
      toast.add({ severity: 'success', summary: 'Sukses', detail: editingUser.value ? 'Pengguna diperbarui' : 'Pengguna ditambahkan', life: 3000 })
      showUserModal.value = false
      await fetchUsers()
    } else {
      toast.add({ severity: 'error', summary: 'Error', detail: res.message || 'Gagal menyimpan pengguna', life: 3000 })
    }
  } catch (e) {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal menyimpan pengguna', life: 3000 })
  } finally {
    userSaving.value = false
  }
}

function confirmDeleteUser(user) {
  deleteTarget.value = user
  deleteType.value = 'user'
  deleteConfirmTitle.value = 'Hapus Pengguna'
  deleteConfirmMessage.value = `Apakah Anda yakin ingin menghapus pengguna "${user.nama}" (${user.username})? Data akan di-soft delete.`
  showDeleteConfirm.value = true
}

// ============ Audit Trail ============
async function fetchAuditTrail() {
  auditLoading.value = true
  try {
    const params = { page: auditPage.value, limit: auditRows.value }
    if (auditUserFilter.value) params.user_id = auditUserFilter.value
    if (auditActivityFilter.value) params.aktivitas = auditActivityFilter.value
    if (auditDateFrom.value) params.dari = formatDateForAPI(auditDateFrom.value)
    if (auditDateTo.value) params.sampai = formatDateForAPI(auditDateTo.value)
    const res = await adminApi.auditTrail(params)
    if (res.success) {
      auditTrail.value = res.items
      auditTotal.value = res.total
    }
  } catch (e) {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal memuat audit trail', life: 3000 })
  } finally {
    auditLoading.value = false
  }
}

function onAuditPageChange(event) {
  auditPage.value = event.page + 1
  auditRows.value = event.rows
  fetchAuditTrail()
}

function resetAuditPage() {
  auditPage.value = 1
  fetchAuditTrail()
}

// ============ Delete Execute ============
async function executeDelete() {
  try {
    let res
    if (deleteType.value === 'user') {
      res = await adminApi.deleteUser(deleteTarget.value.id_user)
    }
    if (res.success) {
      toast.add({ severity: 'success', summary: 'Sukses', detail: 'Data dihapus', life: 3000 })
      if (deleteType.value === 'user') await fetchUsers()
    } else {
      toast.add({ severity: 'error', summary: 'Error', detail: res.message || 'Gagal menghapus', life: 3000 })
    }
  } catch (e) {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal menghapus', life: 3000 })
  }
  showDeleteConfirm.value = false
  deleteTarget.value = null
  deleteType.value = ''
}

// ============ Helpers ============
function formatRoleName(role) {
  const labels: Record<string, string> = {
    admin_ti: 'Administrator TI',
    dokter: 'Dokter',
    petugas_klaim: 'Petugas Klaim',
    admin_rs: 'Admin Rumah Sakit',
  }
  return labels[role] || role
}
</script>

<template>
  <DefaultLayout>
    <div class="admin-page">
      <header class="admin-hero">
        <div class="admin-hero-copy">
          <span class="admin-eyebrow"><i class="pi pi-shield" aria-hidden="true"></i> PUSAT KONTROL</span>
          <h1>Panel Admin</h1>
          <p>Kelola pengguna, klaim, unit, dan aktivitas sistem dari satu tempat.</p>
        </div>
        <div class="admin-hero-actions">
          <button v-if="activeTab === 'users'" @click="openUserModal" class="admin-primary-action" type="button">
            <i class="pi pi-plus" aria-hidden="true"></i>
            <span>Tambah Pengguna</span>
          </button>
        </div>
      </header>

      <div v-if="loading" class="admin-loading">
        <i class="pi pi-spin pi-spinner" aria-hidden="true"></i>
        <p>Memuat data panel...</p>
      </div>

      <template v-else>
        <div class="admin-tabs-wrap">
          <nav class="admin-tabs" role="tablist" aria-label="Bagian panel admin">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            @click="activeTab = tab.key"
            :class="{ 'is-active': activeTab === tab.key }"
            role="tab"
            :aria-selected="activeTab === tab.key"
            type="button"
          >
            {{ tab.label }}
          </button>
          </nav>
        </div>

      <!-- Users Tab -->
      <section v-if="activeTab === 'users'" class="admin-section">
        <div class="admin-section-heading">
          <div>
            <h2>Manajemen Pengguna</h2>
            <p>Atur akun, profesi, akses, dan status pengguna.</p>
          </div>
          <span class="admin-count"><i class="pi pi-users" aria-hidden="true"></i>{{ usersTotal }} pengguna</span>
        </div>
        <div class="admin-filter-bar">
          <label class="admin-search">
            <i class="pi pi-search" aria-hidden="true"></i>
            <InputText v-model="userSearch" placeholder="Cari nama, username, atau role..." class="text-sm" @input="debouncedFetchUsers" />
          </label>
          <div class="admin-select-filter">
            <i class="pi pi-filter" aria-hidden="true"></i>
            <Select
              v-model="userRoleFilter"
              :options="roleFilterOptions"
              optionLabel="label"
              optionValue="value"
              placeholder="Semua Role"
              :pt="{ overlay: { class: 'admin-role-dropdown' } }"
              class="admin-filter-select text-sm"
              aria-label="Filter berdasarkan role"
              @change="resetUserPage"
            />
          </div>
        </div>

        <ModernTable
          :value="users"
          :loading="usersLoading"
          paginator
          :rows="userRows"
          :first="(userPage - 1) * userRows"
          :totalRecords="usersTotal"
          :rowsPerPageOptions="[10, 20, 50]"
          lazy
          dataKey="id_user"
          ariaLabel="Daftar pengguna"
          @page="onUserPageChange"
        >
          <template #header>
            <th scope="col">ID</th>
            <th scope="col">Username</th>
            <th scope="col">Nama</th>
            <th scope="col">Profesi</th>
            <th scope="col">Spesialisasi</th>
            <th scope="col">No. STR</th>
            <th scope="col">Role</th>
            <th scope="col">Unit</th>
            <th scope="col">Status</th>
            <th scope="col">Aksi</th>
          </template>
          <template #row="{ item }">
            <td class="font-mono">{{ item.id_user }}</td>
            <td class="font-mono">{{ item.username }}</td>
            <td class="user-name-cell">{{ item.nama }}</td>
            <td>{{ item.profesi || '-' }}</td>
            <td>{{ item.spesialisasi || '-' }}</td>
            <td class="font-mono">{{ item.no_str || '-' }}</td>
            <td class="role-cell">
              <Select
                v-model="item.role"
                :options="roleFilterOptions"
                optionLabel="label"
                optionValue="value"
                :pt="{ overlay: { class: 'admin-role-dropdown' } }"
                class="admin-role-select w-full text-sm"
                :disabled="usersLoading"
                @change="onUserRoleChange(item)"
              />
            </td>
            <td>{{ item.unit_nama || '-' }}</td>
            <td><StatusBadge :status="item.deleted_at ? 'nonaktif' : 'aktif'" type="user" /></td>
            <td>
              <div class="flex gap-1">
                <Button icon="pi pi-pencil" severity="secondary" text rounded @click="editUser(item)" :disabled="usersLoading" aria-label="Edit pengguna" />
                <Button icon="pi pi-trash" severity="danger" text rounded @click="confirmDeleteUser(item)" :disabled="usersLoading" aria-label="Hapus pengguna" />
              </div>
            </td>
          </template>
        </ModernTable>

      </section>

      <!-- Audit Trail Tab -->
      <section v-if="activeTab === 'audit'" class="admin-section">
        <div class="admin-section-heading">
          <div>
            <h2>Audit Trail</h2>
            <p>Lacak aktivitas penting dan perubahan data di sistem.</p>
          </div>
          <span class="admin-count"><i class="pi pi-history" aria-hidden="true"></i>{{ auditTotal }} aktivitas</span>
        </div>
        <div class="admin-filter-bar">
          <div class="admin-select-filter">
            <i class="pi pi-user" aria-hidden="true"></i>
            <Select
              v-model="auditUserFilter"
              :options="auditUserOptions"
              optionLabel="label"
              optionValue="value"
              placeholder="Semua User"
              class="admin-filter-select"
              aria-label="Filter berdasarkan pengguna"
              @change="resetAuditPage"
            />
          </div>
          <div class="admin-select-filter">
            <i class="pi pi-filter" aria-hidden="true"></i>
            <Select
              v-model="auditActivityFilter"
              :options="auditActivityOptions"
              optionLabel="label"
              optionValue="value"
              placeholder="Semua Aktivitas"
              class="admin-filter-select"
              aria-label="Filter berdasarkan aktivitas"
              @change="resetAuditPage"
            />
          </div>
          <DatePicker
            v-model="auditDateFrom"
            placeholder="Dari tanggal"
            dateFormat="dd/mm/yy"
            showIcon
            class="admin-date-filter"
            aria-label="Aktivitas sejak tanggal"
          />
          <DatePicker
            v-model="auditDateTo"
            placeholder="Sampai tanggal"
            dateFormat="dd/mm/yy"
            showIcon
            class="admin-date-filter"
            aria-label="Aktivitas sampai tanggal"
          />
        </div>

        <ModernTable
          :value="auditTrail"
          :loading="auditLoading"
          paginator
          :rows="auditRows"
          :first="(auditPage - 1) * auditRows"
          :totalRecords="auditTotal"
          :rowsPerPageOptions="[20, 50, 100]"
          lazy
          ariaLabel="Riwayat aktivitas sistem"
          @page="onAuditPageChange"
        >
          <template #header>
            <th scope="col">Waktu</th>
            <th scope="col">User</th>
            <th scope="col">Aktivitas</th>
            <th scope="col">Tabel</th>
            <th scope="col">Data ID</th>
          </template>
          <template #row="{ item }">
            <td class="font-mono">{{ formatTanggalWaktu(item.waktu) }}</td>
            <td class="font-mono user-name-cell">{{ item.user?.nama || item.username || '-' }}</td>
            <td><StatusBadge :status="item.aktivitas" type="activity" /></td>
            <td>{{ item.tabel_terdampak }}</td>
            <td class="font-mono">{{ item.data_id || '-' }}</td>
          </template>
        </ModernTable>

      </section>
      </template>

      <FormModal
        v-model:show="showUserModal"
        :header="editingUser ? 'Edit Pengguna' : 'Tambah Pengguna'"
        :saving="userSaving"
        @update:show="showUserModal = $event"
        @save="saveUser"
      >
        <div v-if="showUserModal" class="form-grid">
          <div class="form-field">
            <label for="username">Username <span class="required">*</span></label>
            <InputText id="username" v-model="userForm.username" :disabled="!!editingUser" class="w-full" placeholder="Masukkan username" />
          </div>
          <div class="form-field">
            <label for="password">Password <span class="required" v-if="!editingUser">*</span></label>
            <InputText id="password" type="password" v-model="userForm.password" class="w-full" placeholder="Masukkan password" />
          </div>
          <div class="form-field">
            <label for="nama">Nama Lengkap <span class="required">*</span></label>
            <InputText id="nama" v-model="userForm.nama" class="w-full" placeholder="Masukkan nama lengkap" />
          </div>
          <div class="form-field">
            <label for="role">Role <span class="required">*</span></label>
            <Select id="role" v-model="userForm.role" :options="roleFilterOptions.filter(o => o.value)" optionLabel="label" optionValue="value" placeholder="Pilih role" class="w-full" />
          </div>
          <div class="form-field">
            <label for="id_unit">Unit <span class="required">*</span></label>
            <InputNumber id="id_unit" v-model="userForm.id_unit" :min="1" class="w-full" />
          </div>
          <div class="form-field full-width">
            <label for="profesi">Profesi</label>
            <InputText id="profesi" v-model="userForm.profesi" class="w-full" placeholder="Masukkan profesi" />
          </div>
          <div class="form-field">
            <label for="spesialisasi">Spesialisasi</label>
            <InputText id="spesialisasi" v-model="userForm.spesialisasi" class="w-full" placeholder="Masukkan spesialisasi" />
          </div>
          <div class="form-field">
            <label for="no_str">No. STR</label>
            <InputText id="no_str" v-model="userForm.no_str" class="w-full" placeholder="Masukkan no. STR" />
          </div>
        </div>
      </FormModal>

      <DeleteConfirm
        :show="showDeleteConfirm"
        @update:show="showDeleteConfirm = $event"
        :title="deleteConfirmTitle"
        :message="deleteConfirmMessage"
        @confirm="executeDelete"
      />

      <Toast />
    </div>
  </DefaultLayout>
</template>

<style scoped>
.admin-page {
  display: flex;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  gap: 12px;
  overflow: hidden;
  color: var(--color-text-primary);
}

.admin-page > header,
.admin-page > .admin-tabs-wrap {
  flex: 0 0 auto;
}

.admin-hero {
  position: relative;
  display: flex;
  min-height: 104px;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  overflow: hidden;
  padding: 18px 24px;
  border: 1px solid rgb(255 255 255 / 8%);
  border-radius: 16px;
  background: linear-gradient(115deg, #102b43 0%, #1c3d5a 62%, #315875 100%);
  box-shadow: 0 12px 28px rgb(19 48 72 / 12%);
  color: white;
}

.admin-hero::after {
  position: absolute;
  top: -90px;
  right: 10%;
  width: 250px;
  height: 250px;
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 50%;
  box-shadow: 0 0 0 35px rgb(255 255 255 / 3%), 0 0 0 70px rgb(255 255 255 / 2%);
  content: '';
  pointer-events: none;
}

.admin-hero-copy,
.admin-hero-actions {
  position: relative;
  z-index: 1;
}

.admin-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  color: #c6d8e5;
  font-size: var(--text-2xs);
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.admin-eyebrow i {
  color: #a8c9dd;
}

.admin-hero h1 {
  margin: 0;
  color: white;
  font-size: clamp(24px, 3vw, 30px);
  font-weight: 600;
  letter-spacing: -0.035em;
  line-height: 1.2;
}

.admin-hero p {
  margin: 8px 0 0;
  color: #d2dee8;
  font-size: var(--text-xs);
}

.admin-primary-action,
.admin-secondary-action {
  display: inline-flex;
  min-height: 42px;
  align-items: center;
  justify-content: center;
  gap: 9px;
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  cursor: pointer;
  font: inherit;
  font-size: var(--text-sm);
  font-weight: 600;
  transition: background-color 140ms ease, border-color 140ms ease, transform 140ms ease;
  white-space: nowrap;
}

.admin-primary-action {
  padding: 0 16px;
  background: white;
  color: var(--color-primary);
  box-shadow: 0 3px 10px rgb(8 25 40 / 14%);
}

.admin-primary-action:hover {
  transform: translateY(-1px);
  background: #f1f6f9;
}

.admin-secondary-action {
  padding: 0 13px;
  border-color: var(--color-border);
  background: white;
  color: var(--color-text-primary);
}

.admin-secondary-action:hover {
  border-color: #b9c8d3;
  background: #f7fafc;
}

.admin-tabs-wrap {
  overflow-x: auto;
  padding: 5px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: #eeede9;
}

.admin-tabs {
  display: flex;
  min-width: max-content;
  gap: 4px;
}

.admin-tabs button {
  min-height: 39px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
  font: inherit;
  font-size: var(--text-sm);
  font-weight: 500;
  transition: background-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
}

.admin-tabs button:hover:not(.is-active) {
  background: rgb(255 255 255 / 55%);
  color: var(--color-text-primary);
}

.admin-tabs button.is-active {
  background: white;
  box-shadow: 0 1px 3px rgb(31 41 55 / 10%);
  color: var(--color-primary);
  font-weight: 600;
}

.admin-section {
  display: flex;
  width: 100%;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  gap: 12px;
  overflow: hidden;
  animation: admin-fade-in 180ms ease-out both;
}

.admin-section-heading {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.admin-section-heading h2 {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--text-lg);
  font-weight: 600;
  letter-spacing: -0.02em;
}

.admin-section-heading p {
  margin: 4px 0 0;
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
}

.admin-count {
  display: inline-flex;
  min-height: 30px;
  align-items: center;
  gap: 7px;
  padding: 0 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  background: white;
  color: #536474;
  font-size: var(--text-2xs);
  font-weight: 600;
  white-space: nowrap;
}

.admin-count i {
  color: #617f96;
}

.admin-filter-bar {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: white;
}

.admin-search {
  display: flex;
  min-width: min(100%, 270px);
  min-height: 38px;
  flex: 1 1 270px;
  align-items: center;
  gap: 9px;
  padding: 0 11px;
  border: 1px solid #dfe3e6;
  border-radius: var(--radius-sm);
  background: #fbfcfc;
  color: #7b8790;
}

.admin-search:focus-within {
  border-color: #8ba6ba;
  box-shadow: 0 0 0 3px rgb(28 61 90 / 8%);
}

.admin-search :deep(.p-inputtext) {
  width: 100%;
  min-width: 0;
  padding: 8px 0;
  border: 0;
  background: transparent;
  box-shadow: none;
  font-size: var(--text-sm);
}

.admin-select-filter {
  display: flex;
  min-height: 38px;
  flex: 0 0 210px;
  align-items: center;
  gap: 9px;
  padding: 0 10px;
  border: 1px solid #dfe3e6;
  border-radius: var(--radius-sm);
  background: #fbfcfc;
  color: #71808a;
  transition: border-color 140ms ease, box-shadow 140ms ease;
}

.admin-select-filter:focus-within {
  border-color: #8ba6ba;
  box-shadow: 0 0 0 3px rgb(28 61 90 / 8%);
}

.admin-select-filter > i {
  flex: 0 0 auto;
  font-size: var(--text-xs);
}

.admin-select-filter .admin-filter-select {
  width: 100%;
  min-width: 0;
}

.admin-select-filter :deep(.p-select) {
  width: 100%;
  min-height: 34px;
  border: 0;
  background: transparent;
  box-shadow: none;
  color: #344653;
  font-size: var(--text-xs);
}

.admin-select-filter :deep(.p-select-label) {
  padding: 7px 0;
}

.admin-select-filter :deep(.p-select-dropdown) {
  width: 28px;
}

.admin-filter-select {
  min-width: 150px;
}

.admin-date-filter {
  display: flex;
  width: 165px;
  min-width: 150px;
  min-height: 38px;
  flex: 0 0 165px;
}

.admin-filter-bar :deep(.admin-date-filter.p-datepicker) {
  overflow: hidden;
  border: 1px solid #dfe3e6;
  border-radius: var(--radius-sm);
  background: #fbfcfc;
  transition: border-color 140ms ease, box-shadow 140ms ease;
}

.admin-filter-bar :deep(.admin-date-filter.p-datepicker:focus-within) {
  border-color: #8ba6ba;
  box-shadow: 0 0 0 3px rgb(28 61 90 / 8%);
}

.admin-filter-bar :deep(.admin-date-filter .p-datepicker-input) {
  width: 100%;
  min-width: 0;
  padding: 7px 10px;
  border: 0;
  background: #fbfcfc;
  box-shadow: none;
  color: #344653;
  font-size: var(--text-xs);
}

.admin-filter-bar :deep(.admin-date-filter .p-datepicker-dropdown) {
  width: 36px;
  border: 0;
  border-left: 1px solid #e5e9eb;
  border-radius: 0;
  background: #f4f7f8;
  color: #526777;
}

.admin-filter-bar :deep(.admin-date-filter .p-datepicker-dropdown:hover) {
  background: #eaf0f3;
  color: var(--color-primary);
}

.admin-info-note {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 9px;
  margin: 0;
  padding: 11px 13px;
  border: 1px solid #dce6ec;
  border-radius: var(--radius-md);
  background: #f5f9fb;
  color: #526777;
  font-size: var(--text-xs);
}

.admin-info-note i {
  color: #527d99;
}

.admin-role-select :deep(.p-select) {
  min-height: 34px;
  border-color: #dce4e8;
  border-radius: var(--radius-sm);
  background: #fff;
  color: #344653;
  font-size: var(--text-xs);
  transition: border-color 140ms ease, box-shadow 140ms ease;
}

.admin-role-select :deep(.p-select:not(.p-disabled):hover) {
  border-color: #aabdc9;
}

.admin-role-select :deep(.p-select:not(.p-disabled).p-focus) {
  border-color: #64849a;
  box-shadow: 0 0 0 3px rgb(28 61 90 / 9%);
}

.admin-loading {
  display: flex;
  flex: 1 1 auto;
  min-height: 0;
  min-height: 220px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 10px;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: white;
  color: var(--color-text-secondary);
  font-size: 13px;
}

.admin-loading i {
  color: var(--color-primary);
  font-size: 22px;
}

.admin-loading p {
  margin: 0;
}

@keyframes admin-fade-in {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 640px) {
  .admin-page {
    gap: 10px;
  }

  .admin-hero {
    min-height: 92px;
    align-items: center;
    flex-direction: row;
    gap: 8px;
    padding: 12px 13px;
  }

  .admin-hero-actions {
    flex: 0 0 auto;
  }

  .admin-hero h1 {
    font-size: 21px;
  }

  .admin-hero p {
    display: none;
  }

  .admin-primary-action {
    min-height: 36px;
    gap: 6px;
    padding: 0 9px;
    font-size: var(--text-2xs);
  }

  .admin-section-heading {
    align-items: flex-start;
    gap: 8px;
  }

  .admin-section-heading h2 {
    font-size: 16px;
  }

  .admin-section-heading p {
    max-width: 30ch;
    font-size: var(--text-2xs);
  }

  .admin-count {
    margin-top: 2px;
    font-size: var(--text-2xs);
  }

  .admin-filter-bar > * {
    width: 100%;
  }

  .admin-select-filter {
    flex-basis: auto;
  }

  .admin-date-filter {
    width: 100%;
    flex-basis: auto;
  }

  .admin-filter-bar {
    max-height: 122px;
    gap: 6px;
    overflow-y: auto;
    padding: 8px;
  }

  .admin-search {
    min-width: 100%;
    min-height: 34px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .admin-section {
    animation: none;
  }
}
</style>