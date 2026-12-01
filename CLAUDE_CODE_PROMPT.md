# Prompt untuk Claude Code CLI: Migrasi Frontend Nexa dari Figma Make

## Konteks
- **Backend**: Go (Gin) + PostgreSQL di `/home/razan/Documents/Semester 3/IF31413 - Rekayasa Perangkat Lunak/Nexa/backend` — sudah jalan di port 8080
- **Frontend Lama (hapus)**: `/home/razan/Documents/Semester 3/IF31413 - Rekayasa Perangkat Lunak/Nexa/frontend` (Vue 3 + PrimeVue + Tailwind v3 + Axios + Vue Router)
- **Frontend Baru (Figma Make)**: `/home/razan/Documents/Semester 3/IF31413 - Rekayasa Perangkat Lunak/Nexa/Aplikasi Front End` (Vue 3 + PrimeVue + Tailwind v4 + Pinia + TypeScript, **pakai fetch + credentials include**)
- **Panduan Integrasi**: `/home/razan/Documents/Semester 3/IF31413 - Rekayasa Perangkat Lunak/Nexa/FRONTEND_INTEGRATION_GUIDE.md` — **wajib baca & ikuti**

## Tujuan
Ganti frontend lama dengan frontend Figma Make, lalu **lengkapi & sambungkan ke backend** supaya semua fitur CRUD, validasi, role-based access, dan analytics jalan.

---

## Langkah yang Harus Dilakukan Claude Code

### 1. Hapus Frontend Lama
```bash
rm -rf "/home/razan/Documents/Semester 3/IF31413 - Rekayasa Perangkat Lunak/Nexa/frontend"
```

### 2. Pindahkan Frontend Figma Make ke Lokasi Frontend
```bash
mv "/home/razan/Documents/Semester 3/IF31413 - Rekayasa Perangkat Lunak/Nexa/Aplikasi Front End" "/home/razan/Documents/Semester 3/IF31413 - Rekayasa Perangkat Lunak/Nexa/frontend"
cd "/home/razan/Documents/Semester 3/IF31413 - Rekayasa Perangkat Lunak/Nexa/frontend"
```

### 3. Install Dependencies & Jalankan Dev Server
```bash
pnpm install
pnpm dev
# Verifikasi jalan di http://localhost:5173 (atau port yang keluar)
```

---

### 4. Perbaiki & Lengkapi API Layer (`src/api/`)

**File yang sudah ada** (review dulu):
- `client.ts` — fetch wrapper dengan `credentials: 'include'`, envelope handling, `ApiError`
- `types.ts` — tipe data (perlu **diperluas** supaya match backend)
- `nexa.ts` — API calls (perlu **ditambah** semua endpoint dari integration guide)

**Tugas**:

#### A. Update `types.ts` — Sesuaikan dengan Entity Backend (`backend/internal/model/entities.go`)
Tambahkan type yang hilang / beda nama field:
```typescript
// AuthUser → match backend: id, username, role, nama_lengkap
export type AuthUser = {
  id: number
  username: string
  role: 'admin_ti' | 'dokter' | 'petugas_klaim' | 'admin_rs'
  nama_lengkap: string
}

// Pasien → match backend: id_pasien, nik, nama_lengkap, tanggal_lahir, jenis_kelamin, alamat, no_telepon, no_bpjs, pekerjaan, status_perkawinan
export type Pasien = {
  id_pasien: number
  nik: string
  nama_lengkap: string
  tanggal_lahir: string  // YYYY-MM-DD
  jenis_kelamin: 'L' | 'P'
  alamat: string
  no_telepon: string | null
  no_bpjs: string | null
  pekerjaan: string | null
  status_perkawinan: string | null
  created_at: string
  updated_at: string
}

// RekamMedis + relations
export type Diagnosis = {
  id_diagnosis: number
  id_rekam: number
  kode_icd10: string
  jenis: 'primer' | 'sekunder'
  icd10?: ICD10
}

export type Tindakan = {
  id_tindakan: number
  id_rekam: number
  kode_tindakan: string
  jumlah: number
  icd9?: ICD9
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
  pasien?: Pasien
  dokter?: Dokter
  diagnoses?: Diagnosis[]
  tindakans?: Tindakan[]
}

// Klaim
export type Klaim = {
  id_klaim: number
  id_rekam: number
  kode_cbgs: string
  nominal_klaim: number
  status_klaim: 'draft' | 'pending' | 'disetujui' | 'ditolak'
  alasan_pending_tolak: string | null
  tanggal_klaim: string
  created_at: string
  updated_at: string
  rekam_medis?: RekamMedis
  cbgs?: CBGS
}

// Master Data
export type Dokter = {
  id_dokter: number
  nip: string
  nama_lengkap: string
  spesialisasi: string
  no_str: string | null
  no_sip: string | null
  id_ruangan: number
  ruangan?: Ruangan
}

export type Ruangan = {
  id_ruangan: number
  nama_ruangan: string
  kode_ruangan: string
  lantai: number
  kapasitas: number
}

export type ICD10 = {
  kode_icd10: string
  nama_diagnosis: string
  deskripsi: string
  kategori: string
}

export type ICD9 = {
  kode_tindakan: string
  nama_tindakan: string
  tarif_standar: number
  kategori: string
}

export type CBGS = {
  kode_cbgs: string
  deskripsi: string
  tarif: number
  versi: string
}

// Pagination envelope
export type Paginated<T> = {
  items: T[]
  total: number
  page: number
  limit: number
  total_pages: number
}

// Dashboard Stats
export type DashboardStats = {
  total_pasien: number
  kunjungan_hari_ini: number
  klaim_pending: number
  klaim_disetujui: number
  klaim_ditolak: number
  // ... tambah field lain dari backend
}

// Analytics
export type AnalyticsKlaimBulanan = Array<{ bulan: string; diajukan: number; disetujui: number; nominal: number }>
export type AnalyticsKlaimStatus = Array<{ status: string; jumlah: number }>
export type AnalyticsTopDiagnosis = Array<{ kode_icd10: string; nama_diagnosis: string; jumlah: number }>
export type AnalyticsTopTindakan = Array<{ kode_tindakan: string; nama_tindakan: string; jumlah: number }>
export type AnalyticsRevenue = Array<{ bulan: string; revenue: number }>
export type AnalyticsPasienPerBulan = Array<{ bulan: string; pasien_baru: number }>
```

#### B. Lengkapi `nexa.ts` — **SEMUA Endpoint dari Integration Guide**

```typescript
// authApi - sudah ada, pastikan return type match AuthUser baru

// pasienApi
export const pasienApi = {
  list: (params: { page?: number; limit?: number; search?: string }) =>
    apiRequest<Paginated<Pasien>>(`/pasien${toQuery(params)}`),
  get: (id: number) => apiRequest<Pasien>(`/pasien/${id}`),
  create: (data: Omit<Pasien, 'id_pasien' | 'created_at' | 'updated_at'>) =>
    apiRequest<Pasien>('/pasien', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<Pasien>) =>
    apiRequest<Pasien>(`/pasien/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => apiRequest<null>(`/pasien/${id}`, { method: 'DELETE' }),
}

// rekamMedisApi
export const rekamMedisApi = {
  list: (params: { page?: number; limit?: number; search?: string }) =>
    apiRequest<Paginated<RekamMedis>>(`/rekam-medis${toQuery(params)}`),
  get: (id: number) => apiRequest<RekamMedis>(`/rekam-medis/${id}`),
  create: (data: {
    id_pasien: number
    id_dokter: number
    jenis_perawatan: 'rawat_jalan' | 'rawat_inap'
    tanggal_kunjungan: string
    tanggal_pulang?: string | null
    keluhan: string
    catatan?: string
    diagnoses: Array<{ kode_icd10: string; jenis: 'primer' | 'sekunder' }>
    tindakans: Array<{ kode_tindakan: string; jumlah: number }>
  }) => apiRequest<RekamMedis>('/rekam-medis', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<typeof create extends (d: infer D) => any ? D : never>) =>
    apiRequest<RekamMedis>(`/rekam-medis/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => apiRequest<null>(`/rekam-medis/${id}`, { method: 'DELETE' }),
  print: (id: number) => apiRequest<{ pdf_base64: string }>(`/rekam-medis/${id}/print`),
}

// klaimApi
export const klaimApi = {
  list: (params: { page?: number; limit?: number; search?: string; status?: string }) =>
    apiRequest<Paginated<Klaim>>(`/klaim${toQuery(params)}`),
  get: (id: number) => apiRequest<Klaim>(`/klaim/${id}`),
  create: (data: { id_rekam: number; kode_cbgs: string; nominal_klaim: number }) =>
    apiRequest<Klaim>('/klaim', { method: 'POST', body: JSON.stringify(data) }),
  updateStatus: (id: number, data: { status_klaim: Klaim['status_klaim']; alasan_pending_tolak?: string | null }) =>
    apiRequest<Klaim>(`/klaim/${id}/status`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id: number) => apiRequest<null>(`/klaim/${id}`, { method: 'DELETE' }),
}

// masterApi
export const masterApi = {
  // Dokter
  dokter: {
    list: (params: { page?: number; limit?: number; search?: string }) =>
      apiRequest<Paginated<Dokter>>(`/master/dokter${toQuery(params)}`),
    create: (data: Omit<Dokter, 'id_dokter' | 'ruangan'>) =>
      apiRequest<Dokter>('/master/dokter', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: Partial<Dokter>) =>
      apiRequest<Dokter>(`/master/dokter/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: number) => apiRequest<null>(`/master/dokter/${id}`, { method: 'DELETE' }),
  },
  // ICD-10
  icd10: {
    search: (q: string, limit = 10) =>
      apiRequest<ICD10[]>(`/master/icd10/search${toQuery({ q, limit })}`),
  },
  // ICD-9
  icd9: {
    search: (q: string, limit = 10) =>
      apiRequest<ICD9[]>(`/master/icd9/search${toQuery({ q, limit })}`),
  },
  // CBGS
  cbgs: {
    list: (params: { page?: number; limit?: number }) =>
      apiRequest<Paginated<CBGS>>(`/master/cbgs${toQuery(params)}`),
    create: (data: Omit<CBGS, 'versi'> & { versi?: string }) =>
      apiRequest<CBGS>('/master/cbgs', { method: 'POST', body: JSON.stringify(data) }),
    update: (kode: string, data: Partial<CBGS>) =>
      apiRequest<CBGS>(`/master/cbgs/${kode}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (kode: string) => apiRequest<null>(`/master/cbgs/${kode}`, { method: 'DELETE' }),
  },
  // Ruangan
  ruangan: {
    list: (params: { page?: number; limit?: number }) =>
      apiRequest<Paginated<Ruangan>>(`/master/ruangan${toQuery(params)}`),
    create: (data: Omit<Ruangan, 'id_ruangan'>) =>
      apiRequest<Ruangan>('/master/ruangan', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: Partial<Ruangan>) =>
      apiRequest<Ruangan>(`/master/ruangan/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: number) => apiRequest<null>(`/master/ruangan/${id}`, { method: 'DELETE' }),
  },
}

// dashboardApi
export const dashboardApi = {
  stats: () => apiRequest<DashboardStats>('/dashboard/stats'),
  aktivitasTerbaru: (limit = 10) => apiRequest<Array<{ id: number; aktivitas: string; user: string; waktu: string }>>(`/dashboard/aktivitas-terbaru${toQuery({ limit })}`),
}

// analyticsApi
export const analyticsApi = {
  klaimBulanan: () => apiRequest<AnalyticsKlaimBulanan>('/analytics/klaim-bulanan'),
  klaimStatus: () => apiRequest<AnalyticsKlaimStatus>('/analytics/klaim-status'),
  pasienPerBulan: () => apiRequest<AnalyticsPasienPerBulan>('/analytics/pasien-per-bulan'),
  topDiagnosis: () => apiRequest<AnalyticsTopDiagnosis>('/analytics/top-diagnosis'),
  topTindakan: () => apiRequest<AnalyticsTopTindakan>('/analytics/top-tindakan'),
  revenue: () => apiRequest<AnalyticsRevenue>('/analytics/revenue'),
}

// adminApi (existing) - pastikan endpoint match backend: /admin/users, /admin/audit-trail
```

#### C. Tambah `utils/format.ts` & `utils/klaimValidation.ts` (copy dari integration guide / frontend lama)

---

### 5. Perbaiki Auth Store (`src/stores/auth.ts`)

- Update `AuthUser` type import dari `types.ts` yang baru
- Role labels: `admin_ti`, `dokter`, `petugas_klaim`, `admin_rs` (sesuai backend)
- Tambah getter `can(roles: string[])` untuk cek role di komponen
- `initialize()` sudah panggil `authApi.me()` — ok

---

### 6. Tambah Router & Route Guards (`src/router/index.ts`)

**Buat file baru** — frontend Figma Make **belum punya router** (single-page di App.vue). Butuh Vue Router untuk:
- `/login` → LoginView
- `/dashboard` → DashboardView (auth required)
- `/pasien` → PasienView (auth required)
- `/rekam-medis` → RekamMedisView (auth required, role: dokter/admin_ti/admin_rs)
- `/klaim` → KlaimView (auth required, role: petugas_klaim/admin_ti)
- `/master/*` → MasterView (auth required, role: admin_ti)
- `/admin/*` → AdminView (auth required, role: admin_ti)
- `/laporan` → LaporanView (auth required, role: admin_rs/admin_ti)

**Guard**:
```typescript
// beforeEach
if (to.meta.requiresAuth && !authStore.isAuthenticated) return '/login'
if (to.meta.roles && !to.meta.roles.includes(authStore.user?.role)) return '/dashboard' // atau 403
```

---

### 7. Pecah `App.vue` Menjadi View Components Terpisah

`App.vue` sekarang **monolith 294 baris** — pecah jadi:
```
src/views/
├── LoginView.vue           (sudah ada)
├── DashboardView.vue       (dari template dashboard di App.vue)
├── PasienView.vue          (dari template pasien + CRUD modal)
├── RekamMedisView.vue      (baru - butuh form diagnosis/tindakan tabs)
├── KlaimView.vue           (dari template klaim + status modal)
├── MasterView.vue          (baru - dokter, ICD10, ICD9, CBGS, ruangan tabs)
├── AdminView.vue           (dari template admin)
├── LaporanView.vue         (baru - analytics charts)
└── NotFoundView.vue
```

**Setiap view**:
- Pakai composables untuk logic (mis. `usePasien`, `useRekamMedis`, `useKlaim`)
- State: `rows`, `loading`, `total`, `page`, `limit`, `search`, `filters`
- Actions: `fetch()`, `create()`, `update()`, `delete()`, `search()`
- Validasi inline + toast error dari `ApiError`

**Komponen reusable** (sudah dipakai di App.vue, pindah ke `src/components/`):
- `ModernTable.vue` — wrapper DataTable PrimeVue dengan pagination lazy
- `DeleteConfirm.vue` — dialog konfirmasi hapus
- `StatusBadge.vue` — badge status klaim (success/warn/danger/info)
- `FormModal.vue` — base modal form dengan slots

---

### 8. Implementasi Fitur yang Hilang di Figma Make

| Fitur | Backend Endpoint | Frontend Action |
|-------|------------------|-----------------|
| **CRUD Pasien lengkap** | POST/PUT/DELETE `/pasien` | Modal create/edit di PasienView |
| **CRUD Rekam Medis + Diagnosis + Tindakan** | POST/PUT `/rekam-medis` dengan nested arrays | Form 3 tabs (Kunjungan, Diagnosis, Tindakan) — lihat frontend lama `RekamMedisView.vue` untuk referensi |
| **ICD-10 AutoComplete** | GET `/master/icd10/search?q=` | AutoComplete di tab Diagnosis |
| **ICD-9 AutoComplete** | GET `/master/icd9/search?q=` | AutoComplete di tab Tindakan + auto-fill tarif |
| **CBGS Select + Auto Tarif** | GET `/master/cbgs` | Select di Klaim create, auto-set nominal |
| **Klaim State Machine** | PATCH `/klaim/:id/status` | Dropdown status dinamis pakai `ALLOWED_TRANSITIONS`, validasi alasan wajib |
| **Master Data CRUD** | `/master/*` | Tabbed view di MasterView (hanya admin_ti) |
| **Analytics Charts** | `/analytics/*` | Chart.js di LaporanView (line, bar, donut) |
| **Dashboard Stats** | `/dashboard/stats` | Stat cards + recent activity |
| **Print Rekam Medis** | GET `/rekam-medis/:id/print` | Button print → download base64 PDF |
| **Audit Log** | `/admin/audit-trail` | Table di AdminView tab Audit Trail |

---

### 9. Environment Variables

Buat `.env` (atau `.env.local`) di root frontend:
```env
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

Update `vite.config.ts` kalau perlu (pastikan `@` alias ke `src`, proxy dev server ke backend kalau mau avoid CORS).

---

### 10. Tailwind v4 + PrimeVue Theme

- Figma Make pakai **Tailwind v4** (`@tailwindcss/vite`) — beda config dengan v3
- PrimeVue v4 pakai `@primeuix/themes` — pastikan theme CSS di-import di `src/index.css` atau `main.ts`
- CSS variables untuk warna status klaim (sudah dipakai di App.vue: `--color-status-pending`, dll) — pastikan definisikan di `index.css`:
```css
@layer base {
  :root {
    --color-status-pending: #f59e0b;
    --color-status-approved: #10b981;
    --color-status-rejected: #ef4444;
    --color-status-draft: #64748b;
    --color-primary: #1c3d5a;
    --color-primary-hover: #163046;
    --color-primary-dark: #0f2436;
    --color-border: #dce6eb;
    --color-text-primary: #1e293b;
    --color-text-secondary: #64748b;
    --color-text-disabled: #94a3b8;
    --radius-xs: 4px;
    --radius-sm: 6px;
    --radius-md: 8px;
    --radius-base: 10px;
    --font-mono: 'JetBrains Mono', monospace;
  }
}
@import 'tailwindcss';
@import '@primeuix/themes/aura';  /* atau theme lain */
```

---

### 11. Testing & Verifikasi

Jalankan backend (`go run cmd/server/main.go` di folder backend), lalu frontend (`pnpm dev`).

**Checklist manual**:
- [ ] Login berhasil → redirect ke dashboard / admin sesuai role
- [ ] Token tersimpan di memory (Pinia), request pakai `Authorization: Bearer` + cookie
- [ ] List Pasien: pagination, search debounce, create/edit/delete modal jalan
- [ ] Rekam Medis: create dengan diagnosis (ICD-10 autocomplete) + tindakan (ICD-9 autocomplete + tarif), edit, delete, print PDF
- [ ] Klaim: create (CBGS select auto tarif), status transition pakai state machine, delete (hanya draft)
- [ ] Master Data: CRUD dokter, CBGS, ruangan (hanya admin_ti)
- [ ] Dashboard: stats cards, chart tren, status donut, recent klaim
- [ ] Analytics: semua 6 chart jalan
- [ ] Role guard: dokter tidak bisa akses master/admin, petugas_klaim tidak bisa akses rekam medis create, dll
- [ ] Logout hapus session & redirect login
- [ ] Error toast muncul kalau backend error (network, 401, 422, 500)

---

### 12. Build Production

```bash
pnpm build
# Output di dist/ — siap deploy ke nginx/vercel/netlify
```

---

## File Referensi Penting (Baca Sebelum Mulai)

1. **Integration Guide**: `/home/razan/Documents/Semester 3/IF31413 - Rekayasa Perangkat Lunak/Nexa/FRONTEND_INTEGRATION_GUIDE.md` — **source of truth untuk endpoint, payload, entity, validasi**
2. **Backend Routes**: `backend/internal/routes/routes.go` — semua endpoint + middleware role
3. **Backend Handlers**: `backend/internal/handlers/*.go` — validasi detail, response shape
4. **Backend Entities**: `backend/internal/model/entities.go` — struct field exact
5. **Frontend Lama (Vue)**: `frontend/src/views/*.vue` — referensi implementasi fitur lengkap (RekamMedisView.vue, KlaimView.vue, PasienView.vue, dll)
6. **Figma Make Frontend**: `frontend/src/` (setelah dipindah) — base yang sudah ada (auth, client, types, App.vue, LoginView)

---

## Catatan Khusus Figma Make → Vue 3 Migration

- **Jangan pakai Axios** — Figma Make sudah pakai `fetch` + `credentials: 'include'` di `client.ts`. Pertahankan.
- **TypeScript strict** — `types.ts` harus ketat, jangan `any`.
- **PrimeVue v4** — komponen: `Button`, `InputText`, `InputNumber`, `Textarea`, `DatePicker`, `Select`, `AutoComplete`, `Dialog`, `DataTable`, `Tag`, `Toast`, `ConfirmDialog`. Import dari `primevue/...`.
- **Pinia** — store di `src/stores/`. Pakai `defineStore` dengan setup syntax.
- **Vue Router** — harus ditambah (belum ada di Figma Make).
- **Chart.js** — untuk analytics, install `chart.js` + `vue-chartjs` atau pakai PrimeVue Chart.
- **Date format** — API terima `YYYY-MM-DD`. Frontend pakai `DatePicker` → format ke API pakai utils.
- **Nominal** — kirim `number` ke API, tampil pakai `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' })`.
- **Responsive** — Tailwind breakpoints: `sm:`, `md:`, `lg:`, `xl:`. Sidebar collapse di `< lg`.

---

## Estimasi Waktu

| Task | Estimasi |
|------|----------|
| Hapus & pindah folder | 5 menit |
| Fix types.ts + nexa.ts (all endpoints) | 45 menit |
| Tambah router + guards | 30 menit |
| Pecah App.vue → views + composables | 60 menit |
| Implement fitur hilang (rekam medis diagnosis/tindakan, ICD autocomplete, CBGS, klaim state machine, master CRUD, analytics) | 90-120 menit |
| Styling & theme consistency | 30 menit |
| Testing end-to-end | 30 menit |
| **Total** | **~4-5 jam** |

---

## Output yang Diharuskan

Claude Code harus menghasilkan:
1. Frontend baru di `/home/razan/Documents/Semester 3/IF31413 - Rekayasa Perangkat Lunak/Nexa/frontend` yang **siap pakai** & **terhubung ke backend**
2. Semua fitur CRUD jalan, validasi match backend, role-based access enforced
3. Code rapi: terpisah per view/composable, TypeScript strict, tidak ada `any` sembarangan
4. Tidak ada error console, tidak ada TypeScript error (`pnpm build` lulus)
5. Dokumentasi singkat di `README.md` frontend cara jalanin dev & build

---

**Mulai sekarang. Baca integration guide dulu, lalu eksekusi step-by-step. Laporkan progress tiap phase.**