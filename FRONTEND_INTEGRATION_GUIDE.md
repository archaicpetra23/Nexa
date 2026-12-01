# Nexa Frontend Integration Guide (Figma Make)

Panduan ini membantu tim Figma Make membangun frontend Nexa yang **siap terhubung** dengan backend Go yang sudah ada. Semua endpoint, payload, dan konvensi diambil dari kode backend aktual.

---

## 1. Ringkasan Arsitektur

| Komponen | Teknologi | Port Default |
|----------|-----------|--------------|
| Backend API | Go (Gin) + PostgreSQL | `8080` |
| Frontend (Figma Make) | Vue 3 + PrimeVue + Vite | `5173` (dev) |
| Auth | JWT (HS256) + HttpOnly Cookie | — |
| Base URL API | `http://localhost:8080/api/v1` | — |

> **Catatan**: Backend sudah mengaktifkan CORS untuk `http://localhost:5173` (lihat `internal/middleware/cors.go`). Jika port frontend berubah, update `ALLOWED_ORIGINS` di backend.

---

## 2. Autentikasi & Session

### Login
```
POST /api/v1/auth/login
Content-Type: application/json

{
  "username": "string",
  "password": "string"
}
```

**Response sukses (200)**:
```json
{
  "success": true,
  "data": {
    "user": { "id": 1, "username": "admin", "role": "admin_ti", "nama_lengkap": "Admin TI" },
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expires_in": 3600
  }
}
```

- Backend **set HttpOnly cookie** `access_token` + return token di body.
- Frontend Figma Make: simpan `access_token` di memory (Pinia/store), **jangan** localStorage (keamanan).
- Header request selanjutnya: `Authorization: Bearer <access_token>`.

### Logout
```
POST /api/v1/auth/logout
Authorization: Bearer <token>
```
Menghapus cookie server-side.

### Cek Session / Me
```
GET /api/v1/auth/me
Authorization: Bearer <token>
```
Return user object (tanpa password). Dipakai untuk auto-login saat refresh halaman.

### Role & Akses
| Role | Deskripsi | Akses Khusus |
|------|-----------|--------------|
| `admin_ti` | Administrator sistem | Hapus data master, kelola user, audit log |
| `dokter` | Dokter pelayanan | CRUD rekam medis, diagnosis, tindakan |
| `petugas_klaim` | Petugas penagihan BPJS | CRUD klaim, ubah status klaim |
| `admin_rs` | Admin rumah sakit | Dashboard analytics, master data read-only |

> Middleware `RequireRole` di backend membatasi endpoint berdasarkan role.

---

## 3. Format Response Standar

**Semua endpoint** mengembalikan envelope seragam:

```json
// Sukses
{
  "success": true,
  "data": { ... },          // object atau array
  "message": "Optional pesan"
}

// Error
{
  "success": false,
  "message": "Deskripsi error",
  "errors": { "field": "pesan validasi" }  // opsional, hanya validasi 422
}
```

**Pagination** (list endpoint):
```json
{
  "success": true,
  "data": {
    "items": [ ... ],
    "total": 100,
    "page": 1,
    "limit": 10,
    "total_pages": 10
  }
}
```

---

## 4. Endpoint API Lengkap

### 4.1 Auth
| Method | Path | Auth | Role | Deskripsi |
|--------|------|------|------|-----------|
| POST | `/auth/login` | ❌ | — | Login, return JWT + cookie |
| POST | `/auth/logout` | ✅ | — | Logout, hapus cookie |
| GET | `/auth/me` | ✅ | — | Get current user |

### 4.2 Pasien (`/pasien`)
| Method | Path | Auth | Role | Deskripsi |
|--------|------|------|------|-----------|
| GET | `/pasien` | ✅ | all | List pasien (pagination, search `q`) |
| GET | `/pasien/:id` | ✅ | all | Detail pasien |
| POST | `/pasien` | ✅ | dokter, admin_ti, admin_rs | Tambah pasien |
| PUT | `/pasien/:id` | ✅ | dokter, admin_ti, admin_rs | Update pasien |
| DELETE | `/pasien/:id` | ✅ | admin_ti | Hapus pasien |

**Payload Pasien** (create/update):
```json
{
  "nik": "string (16 digit, unique)",
  "nama_lengkap": "string",
  "tanggal_lahir": "YYYY-MM-DD",
  "jenis_kelamin": "L/P",
  "alamat": "string",
  "no_telepon": "string",
  "no_bpjs": "string (opsional, unique)",
  "pekerjaan": "string (opsional)",
  "status_perkawinan": "string (opsional)"
}
```

### 4.3 Rekam Medis (`/rekam-medis`)
| Method | Path | Auth | Role | Deskripsi |
|--------|------|------|------|-----------|
| GET | `/rekam-medis` | ✅ | all | List (pagination, search `q` by no RM/nama pasien) |
| GET | `/rekam-medis/:id` | ✅ | all | Detail + diagnosis + tindakan |
| POST | `/rekam-medis` | ✅ | dokter, admin_ti | Buat kunjungan baru |
| PUT | `/rekam-medis/:id` | ✅ | dokter, admin_ti | Update kunjungan |
| DELETE | `/rekam-medis/:id` | ✅ | admin_ti | Hapus kunjungan |
| GET | `/rekam-medis/:id/print` | ✅ | all | Cetak PDF (return base64) |

**Payload Create/Update Kunjungan**:
```json
{
  "id_pasien": 123,
  "id_dokter": 456,
  "jenis_perawatan": "rawat_jalan",  // atau "rawat_inap"
  "tanggal_kunjungan": "2025-01-15",
  "tanggal_pulang": "2025-01-17",     // opsional, wajib jika rawat_inap
  "keluhan": "string",
  "catatan": "string (opsional)",
  "diagnoses": [
    { "kode_icd10": "I10", "jenis": "primer" },
    { "kode_icd10": "E78.5", "jenis": "sekunder" }
  ],
  "tindakans": [
    { "kode_tindakan": "99.04", "jumlah": 1 },
    { "kode_tindakan": "39.95", "jumlah": 2 }
  ]
}
```

> **Validasi backend**:
> - `tanggal_pulang` ≥ `tanggal_kunjungan` (jika rawat_inap)
> - `diagnoses` minimal 1, `kode_icd10` harus exist di master ICD-10
> - `tindakans` minimal 1, `kode_tindakan` harus exist di master ICD-9

### 4.4 Klaim BPJS (`/klaim`)
| Method | Path | Auth | Role | Deskripsi |
|--------|------|------|------|-----------|
| GET | `/klaim` | ✅ | all | List (pagination, search `q`, filter `status`) |
| GET | `/klaim/:id` | ✅ | all | Detail klaim |
| POST | `/klaim` | ✅ | petugas_klaim, admin_ti | Ajukan klaim baru |
| PATCH | `/klaim/:id/status` | ✅ | petugas_klaim, admin_ti | Ubah status klaim |
| DELETE | `/klaim/:id` | ✅ | admin_ti | Hapus klaim (hanya status draft) |

**Payload Create Klaim**:
```json
{
  "id_rekam": 789,
  "kode_cbgs": "A-4-15-I",
  "nominal_klaim": 5000000
}
```

**Payload Update Status**:
```json
{
  "status_klaim": "disetujui",  // draft, pending, disetujui, ditolak
  "alasan_pending_tolak": "string (wajib jika status=pending atau ditolak)"
}
```

**State Machine Status Klaim** (backend enforce):
```
draft → pending → disetujui
  ↓         ↓
  └────────→ ditolak
```
- `disetujui` & `ditolak` **terminal** (tidak bisa diubah lagi).
- `draft` → `disetujui` **tidak boleh** (harus lewat `pending`).

### 4.5 Master Data (`/master`)
| Method | Path | Auth | Role | Deskripsi |
|--------|------|------|------|-----------|
| GET | `/master/dokter` | ✅ | all | List dokter (pagination) |
| POST | `/master/dokter` | ✅ | admin_ti | Tambah dokter |
| PUT | `/master/dokter/:id` | ✅ | admin_ti | Update dokter |
| DELETE | `/master/dokter/:id` | ✅ | admin_ti | Hapus dokter |
| GET | `/master/icd10/search` | ✅ | all | Search ICD-10 (q, limit) |
| GET | `/master/icd9/search` | ✅ | all | Search ICD-9 (q, limit) |
| GET | `/master/cbgs` | ✅ | all | List INA-CBGs (pagination) |
| POST | `/master/cbgs` | ✅ | admin_ti | Tambah CBGs |
| PUT | `/master/cbgs/:kode` | ✅ | admin_ti | Update CBGs |
| DELETE | `/master/cbgs/:kode` | ✅ | admin_ti | Hapus CBGs |
| GET | `/master/ruangan` | ✅ | all | List ruangan |
| POST | `/master/ruangan` | ✅ | admin_ti | Tambah ruangan |
| PUT | `/master/ruangan/:id` | ✅ | admin_ti | Update ruangan |
| DELETE | `/master/ruangan/:id` | ✅ | admin_ti | Hapus ruangan |

**Payload Dokter**:
```json
{
  "nip": "string (unique)",
  "nama_lengkap": "string",
  "spesialisasi": "string",
  "no_str": "string (opsional)",
  "no_sip": "string (opsional)",
  "id_ruangan": 1
}
```

**Payload CBGs**:
```json
{
  "kode_cbgs": "string (unique, format A-4-15-I)",
  "deskripsi": "string",
  "tarif": 5000000,
  "versi": "string (default: 2024)"
}
```

### 4.6 Dashboard & Analytics (`/dashboard`, `/analytics`)
| Method | Path | Auth | Role | Deskripsi |
|--------|------|------|------|-----------|
| GET | `/dashboard/stats` | ✅ | all | Ringkasan: total pasien, kunjungan hari ini, klaim pending/disetujui/ditolak |
| GET | `/dashboard/aktivitas-terbaru` | ✅ | all | 10 aktivitas audit log terbaru |
| GET | `/analytics/klaim-bulanan` | ✅ | admin_rs, admin_ti | Grafik klaim per bulan (12 bln) |
| GET | `/analytics/klaim-status` | ✅ | admin_rs, admin_ti | Distribusi status klaim |
| GET | `/analytics/pasien-per-bulan` | ✅ | admin_rs, admin_ti | Grafik pasien baru per bulan |
| GET | `/analytics/top-diagnosis` | ✅ | dokter, admin_rs, admin_ti | Top 10 diagnosis ICD-10 |
| GET | `/analytics/top-tindakan` | ✅ | dokter, admin_rs, admin_ti | Top 10 tindakan ICD-9 |
| GET | `/analytics/revenue` | ✅ | admin_rs, admin_ti | Revenue bulanan (klaim disetujui) |

---

## 5. Entity / Data Model Reference

### User
```go
type User struct {
  ID           uint   `json:"id"`
  Username     string `json:"username"`
  Role         string `json:"role"`        // admin_ti, dokter, petugas_klaim, admin_rs
  NamaLengkap  string `json:"nama_lengkap"`
  CreatedAt    time.Time `json:"created_at"`
}
```

### Pasien
```go
type Pasien struct {
  ID             uint      `json:"id_pasien"`
  NIK            string    `json:"nik"`
  NamaLengkap    string    `json:"nama_lengkap"`
  TanggalLahir   time.Time `json:"tanggal_lahir"`
  JenisKelamin   string    `json:"jenis_kelamin"`  // L/P
  Alamat         string    `json:"alamat"`
  NoTelepon      string    `json:"no_telepon"`
  NoBPJS         *string   `json:"no_bpjs"`
  Pekerjaan      *string   `json:"pekerjaan"`
  StatusPerkawinan *string `json:"status_perkawinan"`
  CreatedAt      time.Time `json:"created_at"`
  UpdatedAt      time.Time `json:"updated_at"`
}
```

### RekamMedis (Kunjungan)
```go
type RekamMedis struct {
  ID               uint       `json:"id_rekam"`
  IDPasien         uint       `json:"id_pasien"`
  IDDokter         uint       `json:"id_dokter"`
  JenisPerawatan   string     `json:"jenis_perawatan"`   // rawat_jalan / rawat_inap
  TanggalKunjungan time.Time  `json:"tanggal_kunjungan"`
  TanggalPulang    *time.Time `json:"tanggal_pulang"`
  Keluhan          string     `json:"keluhan"`
  Catatan          string     `json:"catatan"`
  CreatedAt        time.Time  `json:"created_at"`
  UpdatedAt        time.Time  `json:"updated_at"`
  
  // Relations (preload)
  Pasien   *Pasien        `json:"pasien,omitempty"`
  Dokter   *Dokter        `json:"dokter,omitempty"`
  Diagnoses []Diagnosis   `json:"diagnoses,omitempty"`
  Tindakans []Tindakan    `json:"tindakans,omitempty"`
}
```

### Diagnosis
```go
type Diagnosis struct {
  ID         uint   `json:"id_diagnosis"`
  IDRekam    uint   `json:"id_rekam"`
  KodeICD10  string `json:"kode_icd10"`
  Jenis      string `json:"jenis"`       // primer / sekunder
  ICD10      *ICD10 `json:"icd10,omitempty"`  // master data
}
```

### Tindakan
```go
type Tindakan struct {
  ID             uint   `json:"id_tindakan"`
  IDRekam        uint   `json:"id_rekam"`
  KodeTindakan   string `json:"kode_tindakan"`
  Jumlah         int    `json:"jumlah"`
  ICD9           *ICD9  `json:"icd9,omitempty"`   // master data (include tarif_standar)
}
```

### Klaim
```go
type Klaim struct {
  ID              uint       `json:"id_klaim"`
  IDRekam         uint       `json:"id_rekam"`
  KodeCBGS        string     `json:"kode_cbgs"`
  NominalKlaim    float64    `json:"nominal_klaim"`
  StatusKlaim     string     `json:"status_klaim"`    // draft, pending, disetujui, ditolak
  AlasanPendingTolak *string `json:"alasan_pending_tolak"`
  TanggalKlaim    time.Time  `json:"tanggal_klaim"`
  CreatedAt       time.Time  `json:"created_at"`
  UpdatedAt       time.Time  `json:"updated_at"`
  
  RekamMedis *RekamMedis `json:"rekam_medis,omitempty"`
  CBGS       *CBGS       `json:"cbgs,omitempty"`
}
```

### Master Data (ICD10, ICD9, CBGS, Dokter, Ruangan)
```go
type ICD10 struct {
  KodeICD10      string `json:"kode_icd10"`
  NamaDiagnosis  string `json:"nama_diagnosis"`
  Deskripsi      string `json:"deskripsi"`
  Kategori       string `json:"kategori"`
}

type ICD9 struct {
  KodeTindakan   string  `json:"kode_tindakan"`
  NamaTindakan   string  `json:"nama_tindakan"`
  TarifStandar   float64 `json:"tarif_standar"`
  Kategori       string  `json:"kategori"`
}

type CBGS struct {
  KodeCBGS   string  `json:"kode_cbgs"`
  Deskripsi  string  `json:"deskripsi"`
  Tarif      float64 `json:"tarif"`
  Versi      string  `json:"versi"`
}

type Dokter struct {
  ID          uint   `json:"id_dokter"`
  NIP         string `json:"nip"`
  NamaLengkap string `json:"nama_lengkap"`
  Spesialisasi string `json:"spesialisasi"`
  NoSTR       string `json:"no_str"`
  NoSIP       string `json:"no_sip"`
  IDRuangan   uint   `json:"id_ruangan"`
  Ruangan     *Ruangan `json:"ruangan,omitempty"`
}

type Ruangan struct {
  ID          uint   `json:"id_ruangan"`
  NamaRuangan string `json:"nama_ruangan"`
  KodeRuangan string `json:"kode_ruangan"`
  Lantai      int    `json:"lantai"`
  Kapasitas   int    `json:"kapasitas"`
}
```

---

## 6. Konvensi Frontend (Figma Make → Vue 3)

### 6.1 HTTP Client Setup
```javascript
// src/api/client.js
import axios from 'axios'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
  timeout: 10000,
  withCredentials: true  // penting untuk HttpOnly cookie
})

// Interceptor: attach Bearer token dari store
client.interceptors.request.use((config) => {
  const token = useAuthStore().accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Interceptor: handle 401 → logout
client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      useAuthStore().logout()
      router.push('/login')
    }
    return Promise.reject(err)
  }
)

export default client
```

### 6.2 Auth Store (Pinia)
```javascript
// src/stores/auth.js
import { defineStore } from 'pinia'
import client from '@/api/client'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    accessToken: null
  }),
  actions: {
    async login(username, password) {
      const res = await client.post('/auth/login', { username, password })
      this.user = res.data.data.user
      this.accessToken = res.data.data.access_token
      return res.data
    },
    async fetchMe() {
      const res = await client.get('/auth/me')
      this.user = res.data.data
    },
    logout() {
      this.user = null
      this.accessToken = null
      client.post('/auth/logout')
    }
  },
  getters: {
    isAuthenticated: (s) => !!s.accessToken,
    role: (s) => s.user?.role,
    canDelete: (s) => s.user?.role === 'admin_ti'
  }
})
```

### 6.3 Komponen UI PrimeVue (Sudah Dipakai Frontend Vue)
| Komponen | Import | Catatan |
|----------|--------|---------|
| Table | `DataTable` / `ModernTable` (custom) | Pagination lazy, sorting |
| Form | `InputText`, `InputNumber`, `Textarea`, `DatePicker`, `Select`, `AutoComplete` | Validasi inline |
| Modal | `Dialog` | Header, footer slot |
| Toast | `ToastService`, `useToast()` | `toast.add({ severity, summary, detail })` |
| Badge | `Tag` / `StatusBadge` (custom) | Warna status klaim |
| Button | `Button` | `severity`, `icon`, `loading` |

### 6.4 Utils Format (Sudah Ada)
```javascript
// src/utils/format.js
export function formatRupiah(n) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)
}
export function formatTanggalSingkat(d) {
  return new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}
export function formatDateForAPI(date) {
  if (!date) return ''
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
```

### 6.5 Validasi Klaim (State Machine)
```javascript
// src/utils/klaimValidation.js
export const ALLOWED_TRANSITIONS = {
  draft: ['pending'],
  pending: ['disetujui', 'ditolak'],
  disetujui: [],
  ditolak: []
}

export function canTransition(current, next, alasan) {
  if (!ALLOWED_TRANSITIONS[current]?.includes(next)) return false
  if ((next === 'pending' || next === 'ditolak') && !alasan?.trim()) return false
  return true
}

export function transitionError(current, next, alasan) {
  if (!ALLOWED_TRANSITIONS[current]?.includes(next)) {
    return `Tidak bisa mengubah status dari ${current} ke ${next}`
  }
  if ((next === 'pending' || next === 'ditolak') && !alasan?.trim()) {
    return 'Alasan wajib diisi untuk status ini'
  }
  return null
}
```

---

## 7. Checklist Integrasi Figma Make

Saat membangun di Figma Make, pastikan hal-hal ini **sudah siap** sebelum connect ke backend:

- [ ] **Environment variable** `VITE_API_BASE_URL` diset ke `http://localhost:8080/api/v1`
- [ ] **Axios instance** dengan `withCredentials: true` + interceptor Bearer token
- [ ] **Auth store** (login, fetchMe, logout, role getters)
- [ ] **Route guards** untuk halaman butuh auth + role check
- [ ] **Error handling global** (toast error dari `err.response.data.message`)
- [ ] **Loading state** di setiap fetch/mutasi
- [ ] **Pagination component** yang kirim `page` & `limit` ke query params
- [ ] **Search debounce** (300ms) pada list Pasien, Rekam Medis, Klaim
- [ ] **Date picker** output format `YYYY-MM-DD` untuk API
- [ ] **AutoComplete ICD-10/ICD-9** hit `/master/icd10/search` & `/master/icd9/search`
- [ ] **Select CBGS** ambil dari `/master/cbgs` (limit 1000), auto-fill tarif
- [ ] **Status Klaim dropdown** dinamis berdasarkan `ALLOWED_TRANSITIONS`
- [ ] **Delete confirmation modal** (reuse component)
- [ ] **Responsive layout** (sidebar collapse, table horizontal scroll < 640px)
- [ ] **Dark mode ready** (CSS variables sudah dipakai di frontend Vue)

---

## 8. Quick Test Endpoints (Postman/cURL)

```bash
# Login
curl -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"password"}' -c cookies.txt

# Get me (pakai cookie)
curl http://localhost:8080/api/v1/auth/me -b cookies.txt

# List pasien
curl "http://localhost:8080/api/v1/pasien?page=1&limit=10&q=john" \
  -H "Authorization: Bearer <token>"

# Buat kunjungan
curl -X POST http://localhost:8080/api/v1/rekam-medis \
  -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{
    "id_pasien": 1, "id_dokter": 2, "jenis_perawatan": "rawat_jalan",
    "tanggal_kunjungan": "2025-01-15", "keluhan": "Sakit kepala",
    "diagnoses": [{"kode_icd10": "G44.1", "jenis": "primer"}],
    "tindakans": [{"kode_tindakan": "99.04", "jumlah": 1}]
  }'
```

---

## 9. Catatan Penting untuk Figma Make

1. **Jangan hardcode URL** — pakai `import.meta.env.VITE_API_BASE_URL`.
2. **Token di memory, bukan localStorage** — HttpOnly cookie sudah handle refresh, tapi access token butuh di memory untuk header.
3. **Tanggal selalu `YYYY-MM-DD`** ke API, format display di frontend bebas.
4. **Nominal uang** — kirim sebagai `number` (bukan string), tampilkan pakai `formatRupiah`.
5. **Search ICD** — gunakan debounce 300ms, minimum 1 karakter.
6. **Validasi frontend = validasi backend** — duplicate rule di FE untuk UX, tapi backend yang final.
7. **Role-based UI** — sembunyikan tombol hapus/create master jika bukan `admin_ti`.
8. **Error toast** — selalu tampilkan `err.response?.data?.message` agar pesan backend tersampaikan.

---

## 10. File Penting di Backend (Referensi Cepat)

| File | Fungsi |
|------|--------|
| `internal/routes/routes.go` | Semua routing + middleware auth/role |
| `internal/handlers/auth.go` | Login, logout, me |
| `internal/handlers/pasien_handler.go` | CRUD Pasien |
| `internal/handlers/rekam_medis_handler.go` | CRUD Rekam Medis + diagnosis/tindakan |
| `internal/handlers/klaim_handler.go` | CRUD Klaim + state machine status |
| `internal/handlers/master_handler.go` | Master data (dokter, ICD10, ICD9, CBGS, ruangan) |
| `internal/handlers/analytics_handler.go` | Dashboard & analytics |
| `internal/model/entities.go` | Struct entity + GORM tags |
| `internal/middleware/cors.go` | CORS config (allow localhost:5173) |

---

> **Versi**: 1.0 — Dibuat berdasarkan kode backend per 2025-01-15. Update saat backend berubah.