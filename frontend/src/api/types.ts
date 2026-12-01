export type AuthUser = {
  id_user: number
  nama: string
  username: string
  profesi: string
  role: string
}

export type Paginated<T> = {
  items: T[]
  total: number
  page: number
  limit: number
}

export type AdminUser = {
  id_user: number
  username: string
  nama: string
  profesi: string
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

export type Patient = {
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
}

export type MedicalRecord = {
  id_rekam: number
  id_pasien: number
  id_dokter: number
  tanggal_kunjungan: string
  tanggal_pulang: string | null
  jenis_perawatan: 'rawat_jalan' | 'rawat_inap'
  keluhan: string
  catatan: string | null
  pasien?: Patient
  dokter?: { nama: string }
}

export type Claim = {
  id_klaim: number
  id_rekam: number
  kode_cbgs: string
  status_klaim: 'draft' | 'pending' | 'disetujui' | 'ditolak'
  tanggal_klaim: string
  nominal_klaim: number
  alasan_pending_tolak: string | null
  created_at: string
  rekam_medis?: MedicalRecord
}

export type DashboardStats = {
  total_pasien: number
  total_klaim: number
  klaim_pending: number
  klaim_disetujui: number
  klaim_ditolak: number
  klaim_draft: number
  total_nominal_disetujui: number
  top_diagnosis: Array<{ kode_icd10: string; nama_diagnosis: string; jumlah: number }>
}
