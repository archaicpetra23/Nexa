export type AuthUser = {
  id: number
  username: string
  role: 'admin_ti' | 'dokter' | 'petugas_klaim' | 'admin_rs'
  nama_lengkap: string
}

export type Paginated<T> = {
  items: T[]
  total: number
  page: number
  limit: number
  total_pages: number
}

// Admin User (from admin handler)
export type AdminUser = {
  id_user: number
  username: string
  nama: string
  profesi: string | null
  spesialisasi: string | null
  no_str: string | null
  id_role: number
  role: string
  id_unit: number
  unit_nama: string
  created_at: string
  updated_at: string
  deleted_at?: string | null
}

// Pasien - matches backend model.Pasien exactly
export type Pasien = {
  id_pasien: number
  nik: string
  no_bpjs: string | null
  nama: string
  tanggal_lahir: string
  jenis_kelamin: 'L' | 'P'
  alamat: string
  no_hp: string | null
  created_at: string
  updated_at: string
  deleted_at?: string | null
}

// Request types for Pasien create/update
export type CreatePasienRequest = {
  nik: string
  no_bpjs?: string | null
  nama: string
  tanggal_lahir: string
  jenis_kelamin: 'L' | 'P'
  alamat: string
  no_hp?: string | null
}

export type UpdatePasienRequest = Partial<CreatePasienRequest>

// ICD10 Master - matches backend model.Diagnosis
export type ICD10 = {
  kode_icd10: string
  nama_diagnosis: string
  kategori: string | null
}

// ICD9 Master - matches backend model.Tindakan
export type ICD9 = {
  kode_tindakan: string
  nama_tindakan: string
  tarif_standar: number
  kategori: string | null
}

export type ICD10Suggestion = {
  label: string
  kode: string
  nama: string
}

export type ICD9Suggestion = {
  label: string
  kode: string
  nama: string
  tarif: number
}

// CBGS Master - matches backend model.TarifCBGs
export type CBGS = {
  kode_cbgs: string
  deskripsi: string
  tarif: number
}

// Role Master
export type Role = {
  id_role: number
  nama_role: string
  deskripsi: string | null
}

// Unit Master
export type Unit = {
  id_unit: number
  nama_unit: string
}

// Dokter - from user response with role dokter
export type Dokter = {
  id_user: number
  username: string
  nama: string
  profesi: string | null
  spesialisasi: string | null
  no_str: string | null
  no_sip: string | null
  id_role: number
  role: string
  id_unit: number
  unit_nama: string
  created_at: string
  updated_at: string
}

// Ruangan - from user response unit
export type Ruangan = {
  id_unit: number
  nama_unit: string
}

// Rekam Medis - matches backend model.RekamMedis with relations
export type DiagnosisItem = {
  id: number
  id_rekam: number
  kode_icd10: string
  jenis: 'primer' | 'sekunder'
  icd10?: ICD10
}

export type TindakanItem = {
  id_detail: number
  id_rekam: number
  kode_tindakan: string
  jumlah: number
  tindakan?: ICD9
}

export type RekamMedis = {
  id_rekam: number
  id_pasien: number
  id_dokter: number
  jenis_perawatan: 'rawat_jalan' | 'rawat_inap'
  tanggal_kunjungan: string
  tanggal_pulang: string | null
  keluhan: string
  catatan: string | null
  created_at: string
  updated_at: string
  deleted_at?: string | null
  pasien?: Pasien
  dokter?: Dokter
  diagnoses?: DiagnosisItem[]
  tindakans?: TindakanItem[]
}

// Request types for Rekam Medis
export type CreateRekamMedisRequest = {
  id_pasien: number
  id_dokter: number
  jenis_perawatan: 'rawat_jalan' | 'rawat_inap'
  tanggal_kunjungan: string
  tanggal_pulang?: string | null
  keluhan: string
  catatan?: string | null
  diagnoses: Array<{ kode_icd10: string; jenis: 'primer' | 'sekunder' }>
  tindakans: Array<{ kode_tindakan: string; jumlah: number }>
}

export type UpdateRekamMedisRequest = {
  id_pasien?: number
  id_dokter?: number
  jenis_perawatan?: 'rawat_jalan' | 'rawat_inap'
  tanggal_kunjungan?: string
  tanggal_pulang?: string | null
  keluhan?: string
  catatan?: string | null
  diagnoses?: Array<{ kode_icd10: string; jenis: 'primer' | 'sekunder' }>
  tindakans?: Array<{ kode_tindakan: string; jumlah: number }>
}

export type AddDiagnosisRequest = {
  kode_icd10: string
  jenis: 'primer' | 'sekunder'
}

export type AddTindakanRequest = {
  kode_tindakan: string
  jumlah: number
}

// Klaim - matches backend model.Klaim exactly
export type Klaim = {
  id_klaim: number
  id_rekam: number
  kode_cbgs: string
  id_petugas_casemix: number
  status_klaim: 'draft' | 'pending' | 'disetujui' | 'ditolak'
  tanggal_klaim: string
  nominal_klaim: number
  alasan_pending_tolak: string | null
  created_at: string
  updated_at: string
  deleted_at?: string | null
  rekam_medis?: RekamMedis
  tarif_cbgs?: CBGS
  petugas_casemix?: AdminUser
}

// Request types for Klaim
export type CreateKlaimRequest = {
  id_rekam: number
  kode_cbgs: string
  nominal_klaim: number
  alasan_pending_tolak?: string | null
}

export type UpdateStatusKlaimRequest = {
  status_klaim: 'draft' | 'pending' | 'disetujui' | 'ditolak'
  alasan_pending_tolak?: string | null
}

// Dashboard
export type DashboardStats = {
  total_pasien: number
  total_klaim: number
  klaim_pending: number
  klaim_disetujui: number
  klaim_ditolak: number
  klaim_draft: number
  total_nominal_disetujui: number
  top_diagnosis: Array<{ kode_icd10: string; nama_diagnosis: string; jumlah: number }>
  top_tindakan: Array<{ kode_tindakan: string; nama_tindakan: string; jumlah: number }>
  revenue: Array<{ bulan: string; revenue: number }>
  pasien_per_bulan: Array<{ bulan: string; pasien_baru: number }>
}

// Analytics
export type AnalyticsKlaimBulanan = Array<{ bulan: string; diajukan: number; disetujui: number; nominal: number }>
export type AnalyticsKlaimStatus = Array<{ status: string; jumlah: number }>
export type AnalyticsPasienPerBulan = Array<{ bulan: string; pasien_baru: number }>
export type AnalyticsTopDiagnosis = Array<{ kode_icd10: string; nama_diagnosis: string; jumlah: number }>
export type AnalyticsTopTindakan = Array<{ kode_tindakan: string; nama_tindakan: string; jumlah: number }>
export type AnalyticsRevenue = Array<{ bulan: string; revenue: number }>

// Audit Trail
export type AuditLog = {
  id_log: number
  id_user: number | null
  tabel_terdampak: string
  aktivitas: 'INSERT' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT'
  data_id: number | null
  waktu: string
  user?: AdminUser
}