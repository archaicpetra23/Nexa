# Nexa Frontend (Figma Make Migration)

Frontend Vue 3 + PrimeVue + Tailwind v4 untuk sistem informasi casemix rumah sakit Nexa.

## Tech Stack

- **Framework**: Vue 3 (Composition API + `<script setup>`)
- **UI Library**: PrimeVue v4 + PrimeIcons + @primeuix/themes (Aura preset)
- **Styling**: Tailwind CSS v4 (via @tailwindcss/vite)
- **State Management**: Pinia 3
- **Routing**: Vue Router 4
- **Charts**: Chart.js v4
- **HTTP Client**: Native `fetch` dengan `credentials: 'include'` (HttpOnly cookie)
- **Build Tool**: Vite 8
- **Language**: TypeScript 5 (strict mode, no `any`)

## Prerequisites

- Node.js 20+
- pnpm 9+
- Backend Nexa running on `http://localhost:8080` (Go + Gin + PostgreSQL)

## Installation

```bash
# Masuk ke direktori frontend
cd frontend

# Install dependencies
pnpm install

# Copy environment file (optional, default sudah benar)
cp .env.example .env
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_BASE_URL` | `http://localhost:8080/api/v1` | Base URL backend API |

File `.env` sudah dikonfigurasi dengan default yang benar.

## Development

```bash
# Jalankan dev server (port 5173)
pnpm dev

# Buka http://localhost:5173
```

## Production Build

```bash
# Build untuk production (output ke dist/)
pnpm build

# Preview build production
pnpm preview
```

## Project Structure

```
frontend/
├── src/
│   ├── api/              # API layer (client, types, nexa endpoints)
│   ├── components/       # Reusable UI components
│   │   ├── ModernTable.vue
│   │   ├── DeleteConfirm.vue
│   │   ├── StatusBadge.vue
│   │   ├── FormModal.vue
│   │   └── PageHeader.vue
│   ├── layouts/
│   │   └── DefaultLayout.vue
│   ├── router/
│   │   └── index.ts
│   ├── stores/
│   │   ├── auth.ts       # Auth store (Pinia)
│   │   └── app.ts        # App store (navigation state)
│   ├── utils/
│   │   ├── format.ts
│   │   ├── klaimValidation.ts
│   │   └── pasienValidation.ts
│   ├── views/
│   │   ├── LoginView.vue
│   │   ├── DashboardView.vue
│   │   ├── PasienView.vue
│   │   ├── RekamMedisView.vue
│   │   ├── KlaimView.vue
│   │   ├── MasterView.vue
│   │   ├── AdminView.vue
│   │   ├── LaporanView.vue
│   │   └── NotFoundView.vue
│   ├── App.vue
│   ├── main.ts
│   └── index.css
├── public/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── .env
```

## Routes & Role Access

| Route | Roles | Description |
|-------|-------|-------------|
| `/login` | Public | Halaman login |
| `/dashboard` | Semua | Dashboard statistik & chart |
| `/pasien` | Semua | CRUD Data Pasien |
| `/rekam-medis` | dokter, admin_ti, admin_rs | CRUD Rekam Medis + Diagnosis/Tindakan |
| `/klaim` | petugas_klaim, admin_ti | CRUD Klaim + State Machine Status |
| `/master` | admin_ti | Master Data (Dokter, ICD-10, ICD-9, CBGS, Ruangan) |
| `/admin` | admin_ti | Admin Panel (Users, Audit Trail) |
| `/laporan` | admin_rs, admin_ti | Analitik 6 Chart |

## Backend Integration

Backend endpoint: `http://localhost:8080/api/v1`

Format Response Standar:
```json
// Sukses
{ "success": true, "data": {...}, "message": "..." }

// Error
{ "success": false, "message": "...", "errors": {...} }

// Pagination
{ "success": true, "data": { "items": [...], "total": 100, "page": 1, "limit": 10, "total_pages": 10 } }
```

Autentikasi: JWT di HttpOnly cookie + header `Authorization: Bearer <token>`

## Fitur Utama

### Dashboard
- Stat cards: total pasien, klaim, pending, disetujui, ditolak, draft, nominal disetujui
- 6 Chart: Klaim bulanan, Status klaim, Pasien/bulan, Top 10 Diagnosis, Top 10 Tindakan, Revenue
- Recent claims table (5 item)

### Pasien
- CRUD modal lengkap dengan validasi
- Search debounce 300ms (NIK, nama, BPJS)
- Pagination lazy load
- Delete hanya admin_ti

### Rekam Medis
- Form 3 tab: Kunjungan, Diagnosis (ICD-10 autocomplete), Tindakan (ICD-9 autocomplete + tarif)
- Print PDF (base64 download)
- Min 1 diagnosis + 1 tindakan wajib
- Validasi tanggal pulang ≥ kunjungan (rawat inap)

### Klaim
- CBGS select → auto-fill nominal dari tarif
- State machine status: draft → pending → disetujui/ditolak (terminal)
- Alasan wajib untuk pending/ditolak
- Delete hanya draft & admin_ti

### Master Data
- 5 tab terpisah: Dokter, ICD-10, ICD-9, CBGS, Ruangan
- Setiap tab: CRUD lengkap dengan pagination & search

### Admin
- Users: CRUD + role assignment (admin_ti, dokter, petugas_klaim, admin_rs)
- Audit Trail: filter user, aktivitas, date range

### Laporan (Analytics)
- 6 chart Chart.js responsif
- Refresh manual & auto-load on mount

## Code Conventions

- **No `any`** - TypeScript strict mode
- **fetch + credentials: 'include'** - No Axios
- **Token di memory (Pinia)** - No localStorage
- **Date API**: `YYYY-MM-DD` (formatDateForAPI)
- **Display date**: `formatTanggalSingkat` (DD MMM YYYY)
- **Currency**: `formatRupiah` (IDR)
- **PrimeVue components** dengan PascalCase
- **Composables** untuk logic reusable

## Troubleshooting

### Build Error: CSS Syntax Error
Periksa file `.vue` bagian `<style>` - pastikan tidak ada trailing period (`.`) pada property CSS, gunakan semicolon (`;`).

### TypeScript Error: Missing Exports
Pastikan semua import dari `../api/nexa` dan `../api/types` tersedia di file tersebut.

### CORS Error
Pastikan backend `internal/middleware/cors.go` allow origin `http://localhost:5173`.

### Auth Loop / 401
Cek `authApi.me()` di `authStore.initialize()` - pastikan backend cookie HttpOnly dikirim dengan benar.

## Contributing

1. Fork & clone repo
2. Buat branch fitur: `git checkout -b feature/nama-fitur`
3. Commit dengan conventional commits
4. Push & buka Pull Request

## License

Internal project - Nexa Casemix Management System