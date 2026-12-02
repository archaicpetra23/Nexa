# Nexa Development Log
(Chronological, newest first)

---

> **Catatan Penggantian Stack (2026-12-02):** Mulai titik ini proyek Nexa tidak lagi memakai
> backend Go dan frontend Vue. Seluruh aplikasi kini berupa satu aplikasi Next.js 14 (App Router,
> TypeScript) dengan Prisma ORM dan PostgreSQL 16. Riwayat entri di bawah catatan ini adalah log
> stack lama dan dipertahankan apa adanya sebagai arsip historis. Kode lama tersedia di branch
> `legacy-archive` dan tag `legacy-archive-2026-12-02`.

## [2026-12-02 21:10] — Keluar dari mode services Vercel agar middleware didukung

- **Agent:** Big Pickle
- **Tipe:** Perbaikan
- **Status:** Selesai
- **Modul:** Deployment / Struktur Repo
- **File terdampak:**
  - `frontend/`, `legacy/`, `dist-frontend/` (dihapus dari `main`, diarsipkan ke branch `legacy-archive`)
  - `vercel.json`, `README.md`, `docs/DevLog.md`
- **Deskripsi:**
  Vercel Services tidak mendukung Next.js middleware dan Edge runtime di dalam service, sedangkan
  aplikasi Nexa memakai `src/middleware.ts` untuk autentikasi, RBAC, dan rate limiter. Karena itu
  project tidak dapat dideploy sebagai multi-service. Seluruh isi repo diarsipkan ke branch
  `legacy-archive` dan tag `legacy-archive-2026-12-02`, lalu folder `frontend/`, `legacy/`, dan
  `dist-frontend/` dihapus dari `main`. `vercel.json` diubah menjadi konfigurasi project Next.js
  tunggal tanpa `services`.
- **Pengujian:**
  `npm run verify` lulus 69 pemeriksaan tanpa kegagalan setelah folder arsip dihapus.
  Branch `legacy-archive` dan tag `legacy-archive-2026-12-02` sudah dipush ke origin.
- **Error/Kendala:** –
- **Next Step:** Hapus project Vercel multi-service lama, lalu impor ulang `main` sebagai project
  Next.js biasa.

## [2026-12-02 20:43] — Pisahkan migrasi database dari build Vercel

- **Agent:** Big Pickle
- **Tipe:** Perbaikan
- **Status:** Selesai
- **Modul:** Deployment
- **File terdampak:**
  - `package.json`
  - `README.md`, `docs/DevLog.md`
- **Deskripsi:**
  Deploy Vercel gagal setelah tahap install. Reproduksi lokal menunjukkan `npm ci` tanpa `.env`
  berhasil, sedangkan `prisma migrate deploy` gagal dengan `P1012 Environment variable not found:
  DIRECT_URL` dan build Next.js sendiri tetap berhasil tanpa database. Karena itu script
  `vercel-build` diubah menjadi `prisma generate && next build`; migrasi dijalankan manual dari
  lokal dengan `prisma:deploy` sebelum aplikasi dipakai. README diperbarui dan diberi peringatan
  agar tidak mengimpor `.env` lokal yang berisi `localhost` ke Vercel.
- **Pengujian:**
  `npm ci` bersih tanpa `.env` lulus, `npm run vercel-build` tanpa `.env` lulus, dan
  `VERIFY_SKIP_BUILD=1 npm run verify` lulus 68 pemeriksaan tanpa kegagalan.
- **Error/Kendala:** –
- **Next Step:** Redeploy Vercel, lalu migrasi dan seed database cloud dari lokal.

## [2026-12-02 19:57] — Konfigurasi vercel.json untuk deploy satu service

- **Agent:** Big Pickle
- **Tipe:** Konfigurasi
- **Status:** Selesai
- **Modul:** Deployment
- **File terdampak:**
  - `vercel.json`, `.vercelignore`
  - `README.md`, `docs/DevLog.md`
- **Deskripsi:**
  Vercel mendeteksi repo sebagai proyek multi-service karena keberadaan `frontend/`,
  `legacy/backend`, dan `legacy/frontend-vue-full`, lalu menolak deploy tanpa `vercel.json`.
  Ditambahkan konfigurasi services dengan satu service `app` (Next.js di root) sebagai
  satu-satunya service publik lewat rewrite catch-all. Arsip lama dikecualikan melalui
  `.vercelignore`. Tidak ada binding karena seluruh Route Handler berada di aplikasi Next.js yang
  sama dan `apiClient` memakai path relatif.
- **Pengujian:**
  `npm run vercel-build` (Prisma generate, migrate deploy, next build) lulus.
  `VERIFY_SKIP_BUILD=1 npm run verify` lulus 68 pemeriksaan tanpa kegagalan.
- **Error/Kendala:** –
- **Next Step:** Import repo di dashboard Vercel dan isi environment variable database cloud.

## [2026-12-02 19:06] — Persiapan deploy Vercel

- **Agent:** Big Pickle
- **Tipe:** Konfigurasi
- **Status:** Selesai
- **Modul:** Deployment / Build
- **File terdampak:**
  - `prisma/schema.prisma`
  - `package.json`
  - `.env.example`, `.gitignore`, `README.md`, `docs/DevLog.md`
- **Deskripsi:**
  Menyiapkan repositori agar dapat dideploy ke Vercel. Generator Prisma mendapat binary target
  `rhel-openssl-3.0.x`, datasource memakai `DIRECT_URL` untuk migrasi di samping `DATABASE_URL`
  untuk runtime, dan ditambahkan script `postinstall` serta `vercel-build`
  (`prisma generate`, `prisma migrate deploy`, `next build`). README memuat panduan environment
  variable Vercel, langkah seeding database cloud, dan catatan pooler serta rate limiter.
- **Pengujian:**
  `npx prisma validate`, `npm run typecheck`, dan `npm run verify` lulus 69 pemeriksaan tanpa
  kegagalan menggunakan `DIRECT_URL` lokal.
- **Error/Kendala:** –
- **Next Step:** Isi database PostgreSQL cloud dan environment variable di dashboard Vercel.

## [2026-12-02 15:14] — Bulk seed 350.000 pasien, kunjungan, dan klaim

- **Agent:** Big Pickle
- **Tipe:** Fitur Baru
- **Status:** Selesai
- **Modul:** Database / Seed
- **File terdampak:**
  - `prisma/seedBulk.ts`
  - `package.json`, `README.md`, `docs/DevLog.md`
- **Deskripsi:**
  Menambahkan skrip bulk seed aditif untuk membuat 350.000 pasien, masing-masing dengan satu
  kunjungan dan satu klaim, tanpa menghapus data demo yang sudah ada. Data disisipkan per batch
  (default 2.000 baris) memakai `createMany` agar memori tetap terkendali. NIK dan No BPJS data
  bulk memakai prefiks `9999`/`999` supaya tidak bertabrakan dengan data demo, status klaim
  terdistribusi ke `disetujui`/`pending`/`draft`/`ditolak` dengan alasan wajib terisi, dan skrip
  bersifat idempoten: penjalanan ulang hanya menambah selisih menuju target.
- **Pengujian:**
  Bulk seed selesai dalam 68,8 detik. Hasil: 350.007 pasien, 350.007 rekam medis, 350.005 klaim,
  tanpa NIK duplikat, tanpa rekam/klaim yatim, dan tanpa alasan status yang tidak valid; ukuran
  database 246 MB. Penjalanan ulang menambah 0 baris. `npm run verify` lulus 69 pemeriksaan
  tanpa kegagalan dengan dataset besar.
- **Error/Kendala:** –
- **Next Step:** –

## [2026-12-02 14:54] — Tombol pensil untuk edit status klaim pada daftar klaim

- **Agent:** Big Pickle
- **Tipe:** Fitur Baru
- **Status:** Selesai
- **Modul:** Klaim
- **File terdampak:**
  - `src/app/(app)/klaim/page.tsx`
  - `src/app/(app)/klaim/KlaimTable.tsx`
  - `src/app/(app)/klaim/[id]/page.tsx`
  - `scripts/verify.sh`, `docs/DevLog.md`
- **Deskripsi:**
  Menambahkan tombol pensil di samping status pada tabel klaim. Tombol langsung menuju panel edit
  status di halaman detail klaim. Tombol hanya tampil untuk `admin_ti` dan `petugas_casemix`;
  status `disetujui` menampilkan ikon nonaktif karena bersifat final, dan `keuangan` tidak melihat
  tombol tersebut.
- **Pengujian:**
  `npm run typecheck`, `npm run lint`, `npx vitest run` (56 test lulus), dan `npm run build` lulus.
  `VERIFY_SKIP_BUILD=1 npm run verify` lulus 68 pemeriksaan tanpa kegagalan, termasuk pemeriksaan
  visibilitas tombol pensil untuk admin dan penyembunyiannya untuk `keuangan`.
- **Error/Kendala:** –
- **Next Step:** –

## [2026-12-02 14:41] — Admin dan petugas casemix dapat mengubah status klaim

- **Agent:** Big Pickle
- **Tipe:** Perbaikan
- **Status:** Selesai
- **Modul:** RBAC / Klaim / Pasien / Rekam Medis / Dokumentasi
- **File terdampak:**
  - `src/lib/permissions.ts`
  - `src/services/pasienService.ts`, `src/services/klaimService.ts`
  - `src/app/api/v1/klaim/route.ts`, `src/app/api/v1/klaim/[id]/status/route.ts`
  - `src/app/api/v1/pasien/route.ts`, `src/app/api/v1/pasien/[id]/route.ts`
  - `src/app/api/v1/rekam-medis/**/route.ts`
  - `src/app/(app)/pasien/page.tsx`, `src/app/(app)/rekam-medis/page.tsx`
  - `src/app/(app)/rekam-medis/[id]/page.tsx`, `src/app/(app)/klaim/[id]/page.tsx`
  - `src/app/(app)/klaim/[id]/ClaimStatusForm.tsx`
  - `src/lib/__tests__/permissions.test.ts`, `src/services/__tests__/*.test.ts`
  - `scripts/verify.sh`, `README.md`, `docs/PRD.md`, `docs/DevLog.md`
- **Deskripsi:**
  Memperbaiki aturan edit status klaim agar `admin_ti` dan `petugas_casemix` sama-sama dapat
  mengubah status klaim dari halaman detail klaim. Sesuai arahan pengguna, `admin_ti` juga diberi
  akses operasional penuh untuk pengujian: registrasi dan pembaruan pasien, pembukaan kunjungan,
  pembaruan rekam medis, diagnosis, tindakan, pembentukan klaim, serta perubahan status klaim.
  Transisi status dan kewajiban alasan untuk status `pending`/`ditolak` tidak berubah. `keuangan`
  tetap tidak dapat mengubah status klaim. Seluruh mutasi tetap tercatat pada audit trail.
- **Pengujian:**
  `npm run typecheck`, `npm run lint`, `npx vitest run` (56 test lulus), dan `npm run build` lulus.
  `npm run verify` lulus 67 pemeriksaan tanpa kegagalan, termasuk round-trip status klaim oleh
  admin dan penolakan `keuangan`.
- **Error/Kendala:** –
- **Next Step:** –

## [2026-12-02 01:12] — Migrasi penuh ke Next.js 14, Prisma, dan PostgreSQL 16

- **Agent:** Big Pickle
- **Tipe:** Fitur Baru
- **Status:** Selesai
- **Modul:** Auth / Pasien / Rekam Medis / Klaim / Keuangan / Laporan / Master / Admin
- **File terdampak:**
  - `package.json`, `next.config.mjs`, `tailwind.config.ts`, `Dockerfile`, `docker-compose.yml`
  - `prisma/schema.prisma`, `prisma/migrations/202612020001_init/migration.sql`, `prisma/seed.ts`
  - `src/middleware.ts`, `src/lib/*.ts`, `src/types/*.ts`, `src/validators/*.ts`
  - `src/app/api/v1/**/route.ts`
  - `src/repositories/*.ts`, `src/services/*.ts`
  - `src/app/(auth)/login/*`, `src/app/(app)/**/page.tsx`, `src/components/**/*`
- **Deskripsi:**
  Mengganti stack legacy Go/Vue dengan satu aplikasi Next.js 14 App Router berlapis route handler,
  service, repository, dan Prisma. Mencakup autentikasi JWT `jose` pada cookie `httpOnly` 8 jam,
  RBAC tujuh role di middleware dan service, registrasi pasien, kunjungan dan diagnosis ICD-10,
  tindakan ICD-9, grouping INA-CBGs, state machine klaim, analitik, ekspor CSV, serta panel admin.
- **Error/Kendala:**
  Skema Prisma tidak memakai `@unique` untuk NIK, nomor BPJS, username, dan STR karena keunikan
  ditegakkan partial unique index pada migrasi SQL; `prisma migrate dev` tidak dipakai agar tidak
  terjadi drift.
- **Next Step:** –

## [2026-12-02 01:12] — Unit test, script verifikasi A-E, dan pembaruan dokumentasi

- **Agent:** Big Pickle
- **Tipe:** Fitur Baru
- **Status:** Selesai
- **Modul:** Testing / Keamanan / Dokumentasi
- **File terdampak:**
  - `src/lib/__tests__/permissions.test.ts`
  - `src/validators/__tests__/validation.test.ts`
  - `src/services/__tests__/klaimService.test.ts`
  - `src/services/__tests__/rekamMedisService.test.ts`
  - `src/services/__tests__/pasienService.test.ts`
  - `scripts/verify.sh`, `package.json`, `README.md`, `docs/DevLog.md`
- **Deskripsi:**
  Menambahkan 50 unit test untuk matriks RBAC, aturan IDOR, validasi Zod, transisi status klaim,
  larangan diagnosis primer ganda, penguncian rekam medis saat klaim disetujui, serta soft delete
  pasien. Menambahkan `scripts/verify.sh` yang menjalankan lima tahap verifikasi: kualitas statis,
  database dan data referensi, smoke test HTTP/RBAC, audit keamanan statis, dan kelengkapan dokumen.
- **Error/Kendala:** –
- **Next Step:** –

## 2026‑11‑09 04:27 (Phase 1 Pre‑Deployment – SSERAPHIM)

### Deployment Infrastructure Readied
- **Deployment strategy**: Named Cloudflare Tunnel (fixed URL `*.cfargotunnel.com`, HTTPS auto)
- **Phase structure**: 2 phases (pre‑deployment fixes, execution)
- **Target environment**: Personal STB mini server (Docker Compose + PostgreSQL)

### Phase 1 Progress ✅
**1.1 Environment & Secrets**
- `.env` created with secure JWT secret (openssl rand -base64 32)
- PostgreSQL credentials & API port configured
- CORS origins set for remote tunnel + local dev

**1.2 Docker Build Validation**
- `docker-compose.yml` syntax fixed (indentation in backend service)
- All services running healthy: postgres, backend, frontend
- Backend API reachable at `http://localhost:8080/health`
- Health check verified with curl

**1.3 Unit Test Suite**
- Backend:
  - date_helper_test.go (valid/invalid parsing)
  - jwt_test.go (GenerateToken, ValidateToken)
  - bcrypt_test.go already existed (full coverage)
  - klaim_usecase_test.go (state transitions, mocks)
  - All backend tests passing
- Frontend:
  - Installed Vitest + jsdom as dev dependencies
  - klaimValidation.test.js (status transitions)
  - pasienValidation.test.js (form validation)
  - format.test.js (Rupiah & date formatting)
  - 100 frontend tests passing

**1.4 Code Consolidation**
- Validation & formatting extracted into `/utils` (backend + frontend)
- State machine sync between frontend (validation.js) & backend (usecase.go)

**1.5 Docker Compose Deployment**
- PostgreSQL: 5432 (healthy)
- Backend Go: 8080 (healthy)
- Frontend Vue: 5173 → 80/tcp (rebuilding after Dockerfile fix)

### Build Issues Resolved
1. **Docker Compose YAML syntax** – corrected indentation in `backend:` service
2. **Dockerfile path mismatch** – build output at `dist-frontend`, not `dist`
3. **Vitest missing** – installed terser (required for Vite v3+)
4. **Frontend service unhealthy** – rebuilding with corrected Dockerfile

### Pending for Phase 2
- Cloudflare account creation (free tier)
- `cloudflared` installation on STB server
- Named Tunnel creation (`nexa` → `*.cfargotunnel.com`)
- systemd service for auto‑start
- Remote verification (professor access)

### Files Created/Modified
- `.env` – environment variables
- `docker-compose.yml` – fixed indentation
- `frontend/Dockerfile` – corrected output path
- `backend/internal/usecase/klaim_usecase_test.go` – mock repo tests
- `frontend/src/utils/*.test.js` – validation & formatting tests
- `DEPLOYMENT_PHASES.md` – two‑phase deployment checklist

---

## Earlier Logs (Historical)
[Previous development logs archived]