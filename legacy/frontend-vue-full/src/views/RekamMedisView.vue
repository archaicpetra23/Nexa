<script setup lang="ts">
import { ref, computed, nextTick, onMounted, watch } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useAuthStore } from '../stores/auth'
import DefaultLayout from '../layouts/DefaultLayout.vue'
import ModernTable from '../components/ModernTable.vue'
import DeleteConfirm from '../components/DeleteConfirm.vue'
import FormModal from '../components/FormModal.vue'
import { formatRupiah, formatTanggalSingkat, formatDateForAPI } from '../utils/format.js'
import { pasienApi, masterApi, rekamMedisApi } from '../api/nexa'
import type { RekamMedis, Pasien, ICD10Suggestion, ICD9Suggestion } from '../api/types'

// PrimeVue components
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import DatePicker from 'primevue/datepicker'
import Textarea from 'primevue/textarea'
import AutoComplete from 'primevue/autocomplete'
import InputNumber from 'primevue/inputnumber'
import Button from 'primevue/button'
import Toast from 'primevue/toast'

const toast = useToast()
const authStore = useAuthStore()

// State
const rekamList = ref([])
const loading = ref(false)
const page = ref(1)
const limit = ref(10)
const total = ref(0)
const search = ref('')
let searchTimeout = null

// Form tabs
const formTabs = [
  { key: 'kunjungan', label: 'Kunjungan' },
  { key: 'diagnosis', label: 'Diagnosis' },
  { key: 'tindakan', label: 'Tindakan' },
]
const activeFormTab = ref('kunjungan')

// Modal state
const showModal = ref(false)
const editing = ref(null)
const saving = ref(false)
const modalTitle = computed(() => editing.value ? 'Edit Kunjungan' : 'Tambah Kunjungan')

// Form data
const form = ref({
  id_pasien: null,
  id_dokter: null,
  jenis_perawatan: '',
  tanggal_kunjungan: null,
  tanggal_pulang: null,
  keluhan: '',
  catatan: '',
  diagnoses: [] as Array<{ kode_icd10: string; jenis: 'primer' | 'sekunder' }>,
  tindakans: [] as Array<{ kode_tindakan: string; jumlah: number }>,
})
const formErrors = ref<Record<string, string>>({})

const jenisPerawatanOptions = [
  { label: 'Rawat Jalan', value: 'rawat_jalan' },
  { label: 'Rawat Inap', value: 'rawat_inap' },
]

// Diagnosis form
const diagnosisForm = ref({ kode_icd10: '', jenis: '' as 'primer' | 'sekunder' | '' })
const jenisOptions = [
  { label: 'Primer', value: 'primer' },
  { label: 'Sekunder', value: 'sekunder' },
]
const icd10Suggestions = ref<ICD10Suggestion[]>([])
const icd10Loading = ref(false)
let icd10SearchTimeout: ReturnType<typeof setTimeout> | null = null

// Tindakan form
const tindakanForm = ref({ kode_tindakan: '', jumlah: 1 })
const icd9Suggestions = ref<ICD9Suggestion[]>([])
const icd9Loading = ref(false)
let icd9SearchTimeout: ReturnType<typeof setTimeout> | null = null

// Delete confirm
const showDeleteConfirm = ref(false)
const deleteTarget = ref(null)

// Pasien and dokter for selects
const pasienOptions = ref<SelectOption[]>([])
const dokterOptions = ref<SelectOption[]>([])

// Types for autocomplete
interface ICD10Suggestion {
  label: string
  kode: string
  nama: string
}

interface ICD9Suggestion {
  label: string
  kode: string
  nama: string
  tarif: number
}

interface SelectOption {
  label: string
  value: number
}

// Lifecycle
onMounted(async () => {
  await Promise.all([fetchPasienOptions(), fetchDokterOptions()])
  await fetchRekam()
})

// Fetch data
async function fetchRekam() {
  loading.value = true
  try {
    const params = { page: page.value, limit: limit.value }
    if (search.value) params.search = search.value
    const res = await rekamMedisApi.list(params)
    if (res.success) {
      rekamList.value = res.items || []
      total.value = res.total || 0
    }
  } catch (e) {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal memuat data rekam medis', life: 3000 })
  } finally {
    loading.value = false
  }
}

async function fetchPasienOptions() {
  try {
    const res = await pasienApi.list({ page: 1, limit: 1000 })
    pasienOptions.value = (res.items || []).map(p => ({
      label: `${p.nama} (NIK: ${p.nik})`,
      value: p.id_pasien,
    }))
  } catch (e) {
    console.error('Failed to fetch pasien options:', e)
  }
}

async function fetchDokterOptions() {
  try {
    const res = await masterApi.dokter.list({ page: 1, limit: 1000 })
    dokterOptions.value = (res.items || []).map(d => ({
      label: `${d.nama} (${d.spesialisasi || 'Umum'})`,
      value: d.id_user,
    }))
  } catch (e) {
    console.error('Failed to fetch dokter options:', e)
  }
}

// Search handlers
function debouncedSearch() {
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    page.value = 1
    fetchRekam()
  }, 300)
}

function onPageChange(event: { page: number; rows: number }) {
  page.value = event.page + 1
  limit.value = event.rows
  fetchRekam()
}

// Modal handlers
function openModal(item: RekamMedis | null) {
  editing.value = item
  activeFormTab.value = 'kunjungan'
  formErrors.value = {}
  if (item) {
    form.value = {
      id_pasien: item.id_pasien,
      id_dokter: item.id_dokter,
      jenis_perawatan: item.jenis_perawatan,
      tanggal_kunjungan: new Date(item.tanggal_kunjungan),
      tanggal_pulang: item.tanggal_pulang ? new Date(item.tanggal_pulang) : null,
      keluhan: item.keluhan,
      catatan: item.catatan || '',
      diagnoses: item.diagnoses?.map(d => ({ kode_icd10: d.kode_icd10, jenis: d.jenis })) || [],
      tindakans: item.tindakans?.map(t => ({ kode_tindakan: t.kode_tindakan, jumlah: t.jumlah })) || [],
    }
  } else {
    form.value = {
      id_pasien: null,
      id_dokter: null,
      jenis_perawatan: '',
      tanggal_kunjungan: null,
      tanggal_pulang: null,
      keluhan: '',
      catatan: '',
      diagnoses: [],
      tindakans: [],
    }
  }
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  editing.value = null
}

// Watch tanggal_kunjungan to update min date for tanggal_pulang
watch(() => form.value.tanggal_kunjungan, (newVal) => {
  if (newVal && form.value.tanggal_pulang) {
    const kunjungan = new Date(newVal)
    const pulang = new Date(form.value.tanggal_pulang)
    if (pulang < kunjungan) {
      form.value.tanggal_pulang = null
    }
  }
})

// ICD-10 autocomplete
function searchICD10(event: { query: string }) {
  if (icd10SearchTimeout) clearTimeout(icd10SearchTimeout)
  icd10SearchTimeout = setTimeout(async () => {
    if (!event.query || event.query.length < 1) {
      icd10Suggestions.value = []
      return
    }
    icd10Loading.value = true
    try {
      const res = await masterApi.icd10.search(event.query, 10)
      if (res.success) {
        icd10Suggestions.value = (res.data || []).map(d => ({
          label: `${d.kode_icd10} - ${d.nama_diagnosis}`,
          kode: d.kode_icd10,
          nama: d.nama_diagnosis,
        }))
      }
    } catch (e) {
      console.error('ICD-10 search error:', e)
    } finally {
      icd10Loading.value = false
    }
  }, 300)
}

function addDiagnosis() {
  if (!diagnosisForm.value.kode_icd10 || !diagnosisForm.value.jenis) {
    toast.add({ severity: 'warn', summary: 'Validasi', detail: 'Kode ICD dan jenis wajib diisi', life: 3000 })
    return
  }
  form.value.diagnoses.push({ ...diagnosisForm.value })
  diagnosisForm.value = { kode_icd10: '', jenis: '' }
  icd10Suggestions.value = []
}

function removeDiagnosis(index: number) {
  form.value.diagnoses.splice(index, 1)
}

function onICD10Select(event: { value: ICD10Suggestion }) {
  if (event.value) {
    diagnosisForm.value.kode_icd10 = event.value.kode
  }
}

// ICD-9 autocomplete
function searchICD9(event: { query: string }) {
  if (icd9SearchTimeout) clearTimeout(icd9SearchTimeout)
  icd9SearchTimeout = setTimeout(async () => {
    if (!event.query || event.query.length < 1) {
      icd9Suggestions.value = []
      return
    }
    icd9Loading.value = true
    try {
      const res = await masterApi.icd9.search(event.query, 10)
      if (res.success) {
        icd9Suggestions.value = (res.data || []).map(t => ({
          label: `${t.kode_tindakan} - ${t.nama_tindakan} (${formatRupiah(t.tarif_standar)})`,
          kode: t.kode_tindakan,
          nama: t.nama_tindakan,
          tarif: t.tarif_standar,
        }))
      }
    } catch (e) {
      console.error('ICD-9 search error:', e)
    } finally {
      icd9Loading.value = false
    }
  }, 300)
}

function addTindakan() {
  if (!tindakanForm.value.kode_tindakan || !tindakanForm.value.jumlah) {
    toast.add({ severity: 'warn', summary: 'Validasi', detail: 'Kode tindakan dan jumlah wajib diisi', life: 3000 })
    return
  }
  form.value.tindakans.push({ ...tindakanForm.value })
  tindakanForm.value = { kode_tindakan: '', jumlah: 1 }
  icd9Suggestions.value = []
}

function removeTindakan(index: number) {
  form.value.tindakans.splice(index, 1)
}

function onICD9Select(event: { value: ICD9Suggestion }) {
  if (event.value) {
    tindakanForm.value.kode_tindakan = event.value.kode
  }
}

// Validation
function validate() {
  formErrors.value = {}
  if (!form.value.id_pasien) formErrors.value.id_pasien = 'Pasien wajib dipilih'
  if (!form.value.id_dokter) formErrors.value.id_dokter = 'Dokter wajib dipilih'
  if (!form.value.jenis_perawatan) formErrors.value.jenis_perawatan = 'Jenis Perawatan wajib dipilih'
  if (!form.value.tanggal_kunjungan) formErrors.value.tanggal_kunjungan = 'Tanggal Kunjungan wajib diisi'
  if (!form.value.keluhan) formErrors.value.keluhan = 'Keluhan wajib diisi'
  if (form.value.jenis_perawatan === 'rawat_inap' && !form.value.tanggal_pulang) {
    formErrors.value.tanggal_pulang = 'Tanggal Pulang wajib diisi untuk Rawat Inap'
  }
  if (form.value.tanggal_pulang && form.value.tanggal_kunjungan) {
    const kunjungan = new Date(form.value.tanggal_kunjungan)
    const pulang = new Date(form.value.tanggal_pulang)
    if (pulang < kunjungan) {
      formErrors.value.tanggal_pulang = 'Tanggal Pulang tidak boleh sebelum Tanggal Kunjungan'
    }
  }

  // Diagnosis validation
  if (form.value.diagnoses.length === 0) {
    formErrors.value.diagnoses = 'Minimal 1 diagnosis wajib ditambahkan'
  } else {
    const hasPrimer = form.value.diagnoses.some(d => d.jenis === 'primer')
    if (!hasPrimer) {
      formErrors.value.diagnoses = 'Minimal 1 diagnosis primer wajib ada'
    }
  }

  // Tindakan validation
  if (form.value.tindakans.length === 0) {
    formErrors.value.tindakans = 'Minimal 1 tindakan wajib ditambahkan'
  }

  return Object.keys(formErrors.value).length === 0
}

// Save
async function save() {
  if (!validate()) {
    // Switch to tab with first error
    if (formErrors.value.diagnoses) activeFormTab.value = 'diagnosis'
    else if (formErrors.value.tindakans) activeFormTab.value = 'tindakan'
    return
  }
  saving.value = true
  try {
    const payload = {
      id_pasien: form.value.id_pasien,
      id_dokter: form.value.id_dokter,
      jenis_perawatan: form.value.jenis_perawatan,
      tanggal_kunjungan: formatDateForAPI(form.value.tanggal_kunjungan),
      tanggal_pulang: form.value.tanggal_pulang ? formatDateForAPI(form.value.tanggal_pulang) : null,
      keluhan: form.value.keluhan,
      catatan: form.value.catatan || '',
      diagnoses: form.value.diagnoses,
      tindakans: form.value.tindakans,
    }
    const res = editing.value
      ? await rekamMedisApi.update(editing.value.id_rekam, payload)
      : await rekamMedisApi.create(payload)
    if (res.success) {
      toast.add({ severity: 'success', summary: 'Sukses', detail: editing.value ? 'Rekam medis diperbarui' : 'Rekam medis ditambahkan', life: 3000 })
      closeModal()
      await fetchRekam()
    } else {
      toast.add({ severity: 'error', summary: 'Error', detail: res.message || 'Gagal menyimpan', life: 3000 })
    }
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Gagal menyimpan'
    toast.add({ severity: 'error', summary: 'Error', detail: message, life: 3000 })
  } finally {
    saving.value = false
  }
}

// Delete
function confirmDelete(item: RekamMedis) {
  deleteTarget.value = item
  showDeleteConfirm.value = true
}

async function executeDelete() {
  try {
    const res = await rekamMedisApi.delete(deleteTarget.value.id_rekam)
    if (res.success) {
      toast.add({ severity: 'success', summary: 'Sukses', detail: 'Rekam medis dihapus', life: 3000 })
      await fetchRekam()
    } else {
      toast.add({ severity: 'error', summary: 'Error', detail: res.message || 'Gagal menghapus', life: 3000 })
    }
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Gagal menghapus'
    toast.add({ severity: 'error', summary: 'Error', detail: message, life: 3000 })
  }
  showDeleteConfirm.value = false
}

// Print PDF
async function printRekamMedis(id: number) {
  try {
    const res = await rekamMedisApi.print(id)
    if (res.success && res.data?.pdf_base64) {
      const byteCharacters = atob(res.data.pdf_base64)
      const byteNumbers = new Array(byteCharacters.length)
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i)
      }
      const byteArray = new Uint8Array(byteNumbers)
      const blob = new Blob([byteArray], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank')
    } else {
      toast.add({ severity: 'error', summary: 'Error', detail: res.message || 'Gagal mencetak PDF', life: 3000 })
    }
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Gagal mencetak PDF'
    toast.add({ severity: 'error', summary: 'Error', detail: message, life: 3000 })
  }
}

// Role check
const canDelete = computed(() => authStore.can(['admin_ti']))
</script>

<template>
  <DefaultLayout>
    <div class="rekam-medis-page">
      <header class="page-header">
        <div>
          <span class="page-kicker">PELAYANAN</span>
          <h1>Rekam Medis</h1>
          <p>Kelola catatan kunjungan pasien, diagnosis, dan tindakan medis.</p>
        </div>
      </header>

      <div class="filter-bar">
        <label class="search-input">
          <i class="pi pi-search" aria-hidden="true"></i>
          <InputText v-model="search" placeholder="Cari nomor RM atau pasien..." @input="debouncedSearch" />
        </label>
        <Button @click="openModal(null)" class="primary-button" type="button">
          <i class="pi pi-plus" aria-hidden="true"></i>
          Tambah Kunjungan
        </Button>
      </div>

      <ModernTable
        :value="rekamList"
        :loading="loading"
        :paginator="true"
        :lazy="true"
        :rows="limit"
        :first="(page - 1) * limit"
        :totalRecords="total"
        :rowsPerPageOptions="[10, 20, 50]"
        dataKey="id_rekam"
        ariaLabel="Daftar rekam medis"
        @page="onPageChange"
      >
        <template #header>
          <th scope="col">No. RM</th>
          <th scope="col">Pasien</th>
          <th scope="col">Tgl. Kunjungan</th>
          <th scope="col">Jenis Perawatan</th>
          <th scope="col">Keluhan</th>
          <th scope="col">Dokter</th>
          <th scope="col">Aksi</th>
        </template>
        <template #row="{ item }">
          <td class="font-mono">{{ item.id_rekam }}</td>
          <td class="user-name-cell">{{ item.pasien?.nama || '-' }}</td>
          <td>{{ formatTanggalSingkat(item.tanggal_kunjungan) }}</td>
          <td>{{ item.jenis_perawatan === 'rawat_jalan' ? 'Rawat Jalan' : 'Rawat Inap' }}</td>
          <td class="complaint-cell">{{ item.keluhan }}</td>
          <td>{{ item.dokter?.nama || '-' }}</td>
          <td>
            <div class="flex gap-1">
              <Button icon="pi pi-pencil" severity="secondary" text rounded @click="openModal(item)" aria-label="Edit rekam medis" />
              <Button icon="pi pi-file-pdf" severity="info" text rounded @click="printRekamMedis(item.id_rekam)" aria-label="Cetak PDF" />
              <Button
                v-if="canDelete"
                icon="pi pi-trash"
                severity="danger"
                text
                rounded
                @click="confirmDelete(item)"
                aria-label="Hapus rekam medis"
              />
            </div>
          </td>
        </template>
      </ModernTable>

      <!-- Form Modal with Tabs -->
      <FormModal
        v-model:show="showModal"
        :header="modalTitle"
        :saving="saving"
        @update:show="showModal = $event"
        @save="save"
      >
        <div v-if="showModal" class="tabs-container">
          <nav class="form-tabs" role="tablist">
            <button
              v-for="tab in formTabs"
              :key="tab.key"
              @click="activeFormTab = tab.key"
              :class="{ 'is-active': activeFormTab === tab.key }"
              role="tab"
              :aria-selected="activeFormTab === tab.key"
              type="button"
            >
              {{ tab.label }}
            </button>
          </nav>

          <!-- Tab: Kunjungan -->
          <div v-if="activeFormTab === 'kunjungan'" class="form-grid">
            <div class="form-field">
              <label for="id_pasien">Pasien <span class="required">*</span></label>
              <Select id="id_pasien" v-model="form.id_pasien" :options="pasienOptions" optionLabel="label" optionValue="value" placeholder="Pilih pasien" class="w-full" />
              <small v-if="formErrors.id_pasien" class="field-error">{{ formErrors.id_pasien }}</small>
            </div>
            <div class="form-field">
              <label for="id_dokter">Dokter <span class="required">*</span></label>
              <Select id="id_dokter" v-model="form.id_dokter" :options="dokterOptions" optionLabel="label" optionValue="value" placeholder="Pilih dokter" class="w-full" />
              <small v-if="formErrors.id_dokter" class="field-error">{{ formErrors.id_dokter }}</small>
            </div>
            <div class="form-field">
              <label for="jenis_perawatan">Jenis Perawatan <span class="required">*</span></label>
              <Select id="jenis_perawatan" v-model="form.jenis_perawatan" :options="jenisPerawatanOptions" optionLabel="label" optionValue="value" placeholder="Pilih jenis perawatan" class="w-full" />
              <small v-if="formErrors.jenis_perawatan" class="field-error">{{ formErrors.jenis_perawatan }}</small>
            </div>
            <div class="form-field">
              <label for="tanggal_kunjungan">Tanggal Kunjungan <span class="required">*</span></label>
              <DatePicker id="tanggal_kunjungan" v-model="form.tanggal_kunjungan" dateFormat="dd/mm/yy" showIcon class="w-full" />
              <small v-if="formErrors.tanggal_kunjungan" class="field-error">{{ formErrors.tanggal_kunjungan }}</small>
            </div>
            <div class="form-field">
              <label for="tanggal_pulang">Tanggal Pulang</label>
              <DatePicker
                id="tanggal_pulang"
                v-model="form.tanggal_pulang"
                dateFormat="dd/mm/yy"
                showIcon
                class="w-full"
                :minDate="form.tanggal_kunjungan"
              />
              <small v-if="formErrors.tanggal_pulang" class="field-error">{{ formErrors.tanggal_pulang }}</small>
            </div>
            <div class="form-field full-width">
              <label for="keluhan">Keluhan <span class="required">*</span></label>
              <Textarea id="keluhan" v-model="form.keluhan" rows="3" class="w-full" />
              <small v-if="formErrors.keluhan" class="field-error">{{ formErrors.keluhan }}</small>
            </div>
            <div class="form-field full-width">
              <label for="catatan">Catatan</label>
              <Textarea id="catatan" v-model="form.catatan" rows="3" class="w-full" />
            </div>
          </div>

          <!-- Tab: Diagnosis -->
          <div v-if="activeFormTab === 'diagnosis'" class="diagnosis-tab">
            <div v-if="!editing" class="empty-state">
              <i class="pi pi-info-circle" aria-hidden="true"></i>
              <p>Simpan kunjungan dulu untuk menambah diagnosis</p>
            </div>
            <div v-else class="form-grid">
              <div class="form-field full-width">
                <label for="icd10-search">ICD-10 <span class="required">*</span></label>
                <AutoComplete
                  id="icd10-search"
                  v-model="diagnosisForm.kode_icd10"
                  :suggestions="icd10Suggestions"
                  :loading="icd10Loading"
                  placeholder="Cari kode atau diagnosis..."
                  @complete="searchICD10"
                  @select="onICD10Select"
                  field="label"
                  class="w-full"
                >
                  <template #item="{ item }">
                    <div class="icd-item">
                      <span class="code font-mono">{{ item.kode }}</span>
                      <span class="name">{{ item.nama }}</span>
                    </div>
                  </template>
                </AutoComplete>
              </div>
              <div class="form-field">
                <label for="jenis">Jenis <span class="required">*</span></label>
                <Select id="jenis" v-model="diagnosisForm.jenis" :options="jenisOptions" optionLabel="label" optionValue="value" placeholder="Pilih jenis" class="w-full" />
              </div>
              <div class="form-field full-width">
                <Button @click="addDiagnosis" class="secondary-button" type="button">
                  <i class="pi pi-plus" aria-hidden="true"></i>
                  Tambah Diagnosis
                </Button>
              </div>
              <div v-if="form.diagnoses.length" class="form-field full-width">
                <span class="label">Diagnosis yang ditambahkan</span>
                <div class="diagnosis-list">
                  <div v-for="(diag, idx) in form.diagnoses" :key="idx" class="diagnosis-item">
                    <span class="font-mono">{{ diag.kode_icd10 }} ({{ diag.jenis }})</span>
                    <Button icon="pi pi-trash" severity="danger" text rounded @click="removeDiagnosis(idx)" aria-label="Hapus diagnosis" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Tab: Tindakan -->
          <div v-if="activeFormTab === 'tindakan'" class="tindakan-tab">
            <div v-if="!editing" class="empty-state">
              <i class="pi pi-info-circle" aria-hidden="true"></i>
              <p>Simpan kunjungan dulu untuk menambah tindakan</p>
            </div>
            <div v-else class="form-grid">
              <div class="form-field full-width">
                <label for="icd9-search">ICD-9 CM <span class="required">*</span></label>
                <AutoComplete
                  id="icd9-search"
                  v-model="tindakanForm.kode_tindakan"
                  :suggestions="icd9Suggestions"
                  :loading="icd9Loading"
                  placeholder="Cari kode atau tindakan..."
                  @complete="searchICD9"
                  @select="onICD9Select"
                  field="label"
                  class="w-full"
                >
                  <template #item="{ item }">
                    <div class="icd-item">
                      <span class="code font-mono">{{ item.kode }}</span>
                      <span class="name">{{ item.nama }}</span>
                      <span class="tarif">{{ formatRupiah(item.tarif) }}</span>
                    </div>
                  </template>
                </AutoComplete>
              </div>
              <div class="form-field">
                <label for="jumlah">Jumlah <span class="required">*</span></label>
                <InputNumber id="jumlah" v-model="tindakanForm.jumlah" :min="1" class="w-full" />
              </div>
              <div class="form-field full-width">
                <Button @click="addTindakan" class="secondary-button" type="button">
                  <i class="pi pi-plus" aria-hidden="true"></i>
                  Tambah Tindakan
                </Button>
              </div>
              <div v-if="form.tindakans.length" class="form-field full-width">
                <span class="label">Tindakan yang ditambahkan</span>
                <div class="tindakan-list">
                  <div v-for="(tind, idx) in form.tindakans" :key="idx" class="tindakan-item">
                    <span class="font-mono">{{ tind.kode_tindakan }} x{{ tind.jumlah }}</span>
                    <Button icon="pi pi-trash" severity="danger" text rounded @click="removeTindakan(idx)" aria-label="Hapus tindakan" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </FormModal>

      <DeleteConfirm
        :show="showDeleteConfirm"
        @update:show="showDeleteConfirm = $event"
        :title="`Konfirmasi Hapus`"
        :message="`Apakah Anda yakin ingin menghapus rekam medis ID: ${deleteTarget?.id_rekam}?`"
        @confirm="executeDelete"
      />

      <Toast />
    </div>
  </DefaultLayout>
</template>

<style scoped>
.rekam-medis-page {
  display: grid;
  gap: 18px;
  animation: page-enter 240ms ease-out both;
}

.page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
}

.page-kicker {
  display: block;
  color: var(--color-text-secondary);
  font-size: var(--text-2xs);
  font-weight: 600;
  letter-spacing: 1.25px;
  text-transform: uppercase;
}

.page-header h1 {
  margin: 8px 0 5px;
  color: var(--color-primary-dark);
  font-size: var(--text-2xl);
  font-weight: 600;
  letter-spacing: -0.7px;
}

.page-header p {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.filter-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: white;
}

.search-input {
  display: flex;
  min-width: min(100%, 320px);
  min-height: 40px;
  flex: 1 1 320px;
  align-items: center;
  gap: 10px;
  padding: 0 12px;
  border: 1px solid #dfe3e6;
  border-radius: var(--radius-sm);
  background: #fbfcfc;
  color: #7b8790;
}

.search-input:focus-within {
  border-color: #8ba6ba;
  box-shadow: 0 0 0 3px rgb(28 61 90 / 8%);
}

.search-input :deep(.p-inputtext) {
  width: 100%;
  min-width: 0;
  padding: 9px 0;
  border: 0;
  background: transparent;
  box-shadow: none;
}

.primary-button {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  gap: 8px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--radius-base);
  background: var(--color-primary);
  color: white;
  cursor: pointer;
  font: inherit;
  font-size: var(--text-sm);
  font-weight: 600;
  white-space: nowrap;
  transition: background-color 140ms ease;
}

.primary-button:hover {
  background: var(--color-primary-hover);
}

.complaint-cell {
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tabs-container {
  margin-top: 10px;
}

.form-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--color-border);
}

.form-tabs button {
  padding: 6px 12px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
  font-size: var(--text-xs);
  font-weight: 500;
  transition: background-color 140ms ease, color 140ms ease;
}

.form-tabs button:hover:not(.is-active) {
  background: #f0f3f5;
}

.form-tabs button.is-active {
  color: var(--color-primary);
  font-weight: 600;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.form-field {
  display: grid;
  gap: 6px;
}

.form-field.full-width {
  grid-column: 1 / -1;
}

.form-field label {
  color: var(--color-text-primary);
  font-size: 13px;
  font-weight: 500;
}

.required {
  color: #B54245;
}

.field-error {
  color: #B54245;
  font-size: var(--text-2xs);
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 32px;
  color: var(--color-text-secondary);
  text-align: center
}

.empty-state i {
  font-size: 24px;
  color: var(--color-text-disabled);
}

.diagnosis-tab,
.tindakan-tab {
  margin-bottom: 12px;
}

.icd-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 0;
}

.icd-item .code {
  flex: 0 0 auto;
  font-weight: 600;
  color: var(--color-primary);
}

.icd-item .name {
  flex: 1;
  color: var(--color-text-primary);
}

.icd-item .tarif {
  flex: 0 0 auto;
  color: var(--color-text-secondary);
  font-size: var(--text-2xs);
}

.secondary-button {
  display: inline-flex;
  min-height: 36px;
  align-items: center;
  gap: 6px;
  padding: 0 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: white;
  color: var(--color-primary);
  cursor: pointer;
  font: inherit;
  font-size: var(--text-xs);
  font-weight: 600;
  transition: background-color 140ms ease;
}

.secondary-button:hover {
  background: #f5f8fa;
}

.diagnosis-list,
.tindakan-list {
  display: grid;
  gap: 8px;
}

.diagnosis-item,
.tindakan-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid #dce6eb;
  border-radius: var(--radius-sm);
  background: #f8fafc;
}

.label {
  display: block;
  color: var(--color-text-primary);
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 10px;
}

@media (max-width: 640px) {
  .form-grid {
    grid-template-columns: 1fr;
  }

  .filter-bar {
    flex-direction: column;
    align-items: stretch;
  }

  .search-input {
    min-width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .rekam-medis-page {
    animation: none;
  }
}
</style>