# Nexa — Sistem Informasi Casemix Terintegrasi

**Nexa** adalah aplikasi web rekam medis dan penagihan terintegrasi berbasis **Next.js 14 (App Router)** yang dirancang untuk mempercepat siklus operasional klaim BPJS Kesehatan di Rumah Sakit Umum Daerah (RSUD). Sistem ini menjembatani _data silos_ antara loket pendaftaran, dokter DPJP, perawat bangsal, koder Casemix, dan bagian keuangan.

## Tech Stack

- **Framework Fullstack:** Next.js 14 (App Router, React 18, TypeScript)
- **Database & ORM:** PostgreSQL 16 + Prisma ORM (dengan indeks `pg_trgm`)
- **UI & Styling:** Tailwind CSS, shadcn/ui (Radix UI), TanStack Table, Lucide Icons
- **Validasi & Keamanan:** Zod, JWT (`jose`) via `HttpOnly` Cookie, `bcryptjs`, Next.js Middleware RBAC
- **Testing:** Vitest + React Testing Library

---

## Prerequisites

Sebelum mulai, pastikan hal berikut sudah terpenuhi:

| Kebutuhan             | Keterangan                                                                   |
| :-------------------- | :--------------------------------------------------------------------------- |
| **Docker Desktop**    | Windows / macOS / Linux. Untuk Windows wajib mengaktifkan backend **WSL 2**. |
| **Docker Compose v2** | Sudah termasuk di Docker Desktop. Cek dengan `docker compose version`.       |
| **Node.js 20 LTS**    | Diperlukan jika menjalankan aplikasi secara lokal tanpa Docker. Versi tersedia di `.nvmrc`. |
| **Port bebas**        | Port `5432` (PostgreSQL) dan `3000` (Next.js) tidak dipakai aplikasi lain.   |

> **Catatan untuk pengguna Windows:** seluruh perintah di panduan ini dijalankan di **PowerShell** atau **Git Bash**. Kalau memakai CMD, perintah `cp` diganti `copy`.

---

## Quick Start (Docker) — Cara Termudah & Disarankan

Cara ini tidak perlu install PostgreSQL secara manual. Database dan aplikasi Next.js dijalankan dalam satu jaringan Docker.

### 1. Masuk ke Folder Project

```bash
cd "Nexa"
```

### 2. Buat File `.env`

Salin template konfigurasi dari `.env.example`:

```bash
cp .env.example .env
```

Lalu buka `.env` dan isi nilainya:

```dotenv
# PostgreSQL
POSTGRES_USER=nexa
POSTGRES_PASSWORD=nexa123
POSTGRES_DB=nexa
DATABASE_URL="postgresql://nexa:nexa123@localhost:5432/nexa?schema=public"

# Keamanan & Sesi
JWT_SECRET="GANTI_DENGAN_HASIL_OPENSSL"
COOKIE_SECURE=false
ENABLE_HSTS=false
NODE_ENV=development
RATE_LIMIT_ENABLED=true

# Data demo
SEED_DEMO_ACCOUNTS=true
```

Di Docker Compose, `DATABASE_URL` otomatis diarahkan ke host `postgres` sehingga nilai di atas hanya dipakai saat menjalankan aplikasi langsung di mesin lokal.

**Generate `JWT_SECRET`** (wajib, minimal 32 karakter):

```bash
# Linux / macOS / Git Bash
openssl rand -base64 32
```

```powershell
# Windows PowerShell
$b = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
[Convert]::ToBase64String($b)
```

Copy hasilnya ke baris `JWT_SECRET=` pada file `.env`.

### 3. Build & Run

```bash
docker compose up --build -d
```

### 4. Verifikasi Service Jalan

Cek status container:

```bash
docker compose ps
```

Pastikan `postgres` berstatus `Up (healthy)` dan `app` berstatus `Up`, lalu cek endpoint health:

```bash
curl http://localhost:3000/api/health
```

Harus membalas:

```json
{ "message": "Nexa API running", "success": true }
```

### 5. Akses Aplikasi & Login

Buka browser pada alamat:

```
http://localhost:3000
```

Saat container pertama kali dijalankan, entrypoint otomatis mengeksekusi migrasi Prisma (`npx prisma migrate deploy`) dan mengisi data referensi (`npx prisma db seed`). Akun demo hanya dibuat jika `SEED_DEMO_ACCOUNTS=true`; pada deployment produksi tanpa akun demo, set nilainya menjadi `false`.

**Akun demo yang tersedia** — password semuanya `password123`:

| Username    | Role              | Password      |
| :---------- | :---------------- | :------------ |
| `admin`     | `admin_ti`        | `password123` |
| `petugas`   | `petugas_rm`      | `password123` |
| `dokter`    | `dokter_dpjp`     | `password123` |
| `perawat`   | `perawat`         | `password123` |
| `casemix`   | `petugas_casemix` | `password123` |
| `keuangan`  | `keuangan`        | `password123` |
| `manajemen` | `manajemen`       | `password123` |

> Gunakan akun `admin` untuk akses penuh, dan akun lain untuk mencoba pembatasan hak akses (RBAC) per role.

### 6. Stop & Cleanup

```bash
# Stop semua service (data database TETAP tersimpan)
docker compose down

# Stop + hapus volume (PERINGATAN: data DB akan hilang dan di-seed ulang saat start berikutnya)
docker compose down -v
```

---

## Quick Start (Local) — Tanpa Docker

Untuk development dengan Fast Refresh yang lebih cepat.

### 1. Install Dependencies

Pastikan **Node.js 20+** dan **PostgreSQL 16** sudah terpasang, lalu jalankan:

```bash
npm ci
```

### 2. Konfigurasi Database & `.env`

Buat database bernama `nexa` di PostgreSQL lokal, salin `.env.example` ke `.env`, dan sesuaikan `DATABASE_URL`:

```dotenv
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/nexa?schema=public"
DIRECT_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/nexa?schema=public"
JWT_SECRET="OUTPUT_DARI_OPENSSL"
COOKIE_SECURE=false
NODE_ENV=development
RATE_LIMIT_ENABLED=true
SEED_DEMO_ACCOUNTS=true
```

### 3. Migrasi Database & Seeding

```bash
npm run prisma:deploy
npm run prisma:seed
```

`prisma:deploy` menerapkan migrasi yang sudah tersedia tanpa membuat migrasi baru. Gunakan
`prisma:migrate` hanya saat memang sedang mengembangkan perubahan skema; keunikan NIK, nomor BPJS,
username, dan STR ditegakkan lewat partial unique index pada SQL migrasi sehingga schema Prisma
tidak memakai `@unique` untuk kolom tersebut.

Untuk dataset volume besar (pasien, kunjungan, dan klaim), jalankan bulk seed:

```bash
# Default 350.000 pasien, masing-masing satu kunjungan dan satu klaim
npm run prisma:seed:bulk

# Ubah jumlah target dan ukuran batch bila perlu
BULK_SEED_COUNT=500000 BULK_SEED_BATCH=5000 npm run prisma:seed:bulk
```

Bulk seed bersifat aditif: data yang sudah ada tidak dihapus, dan penjalanan ulang hanya menambah
selisih menuju target. NIK/No BPJS data bulk memakai prefiks `9999`/`999` agar tidak bertabrakan
dengan data demo. Jalankan `npm run prisma:seed` lebih dulu agar akun demo `dokter` dan `casemix`
serta tarif CBGs tersedia.

### 4. Jalankan Development Server & Test

```bash
# Jalankan server development di http://localhost:3000
npm run dev

# Verifikasi kualitas kode
npm run typecheck
npm run lint

# Jalankan unit & integration test (Vitest)
npm run test

# Verifikasi menyeluruh (build, migrasi, data referensi, RBAC, header keamanan)
npm run verify
```

`npm run verify` menjalankan lima tahap: kualitas statis, database, smoke test HTTP/RBAC, audit keamanan statis, dan kelengkapan dokumentasi. Gunakan `VERIFY_SKIP_BUILD=1` untuk melewati build ulang dan `VERIFY_BASE_URL` untuk menguji server yang sudah berjalan.

---

## Deploy ke Vercel

### CI/CD dengan GitHub Actions

Workflow pada `.github/workflows/ci-cd.yml` menjalankan validasi Prisma, type check, lint,
unit test, dan production build pada setiap pull request menuju `main` dan setiap push ke `main`.
Deploy production hanya dijalankan setelah semua pemeriksaan berhasil pada push ke `main`.
Pull request hanya diuji dan tidak pernah di-deploy.

Agar deploy otomatis aktif, tambahkan tiga **Actions secrets** di repository GitHub melalui
**Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Nilai |
| :--- | :--- |
| `VERCEL_TOKEN` | Token dari pengaturan akun Vercel |
| `VERCEL_ORG_ID` | ID team/account dari pengaturan Vercel |
| `VERCEL_PROJECT_ID` | ID project Nexa dari pengaturan project Vercel |

Environment produksi seperti `DATABASE_URL`, `DIRECT_URL`, dan `JWT_SECRET` tetap disimpan di
pengaturan project Vercel; jangan masukkan nilainya ke GitHub Actions atau ke repository.
Pastikan project Vercel yang dipilih sudah memiliki environment variable produksi dan build
berhasil secara manual satu kali. Jika deploy produksi juga otomatis diaktifkan melalui integrasi
Git Vercel, nonaktifkan salah satu jalur tersebut agar tidak terjadi deploy ganda.

Vercel tidak dapat menjangkau PostgreSQL lokal (`localhost`). Siapkan database PostgreSQL
terkelola (Neon, Supabase, Vercel Postgres, atau provider lain) sebelum deploy, lalu gunakan
connection string dari provider tersebut.

Repo ini dideploy sebagai satu project Next.js biasa, bukan mode services. `vercel.json` hanya
mengatur framework dan build command, sehingga `src/middleware.ts` untuk autentikasi, RBAC, dan
rate limiter tetap berjalan. Folder arsip stack lama sudah tidak ada di branch `main`; salinannya
tersedia di branch `legacy-archive` dan tag `legacy-archive-2026-12-02`.

1. Impor repository GitHub ini di dashboard Vercel dan pilih framework Next.js. Jika project
   Vercel lama dibuat sebagai multi-service, hapus project itu lalu impor ulang dari branch
   `main` agar terdeteksi sebagai aplikasi Next.js tunggal.
2. Tambahkan Environment Variables untuk Production (ulangi untuk Preview bila perlu):

   | Variabel | Nilai |
   | :--- | :--- |
   | `DATABASE_URL` | Connection string pooler (Neon: host memakai `-pooler`) |
   | `DIRECT_URL` | Connection string langsung/non-pooler untuk migrasi |
   | `JWT_SECRET` | Hasil `openssl rand -base64 32` (jangan pakai nilai lokal) |
   | `COOKIE_SECURE` | `true` |
   | `ENABLE_HSTS` | `true` (opsional) |
   | `RATE_LIMIT_ENABLED` | `true` |
   | `SEED_DEMO_ACCOUNTS` | `false` (seed tidak dijalankan Vercel; isi data manual) |

3. Deploy. Script `vercel-build` menjalankan `prisma generate` lalu `next build`. Migrasi tidak
   dijalankan saat build agar proses deploy tidak bergantung pada koneksi database dari mesin
   Vercel; migrasi dijalankan sekali dari lokal pada langkah berikut.
4. Sebelum aplikasi dipakai, jalankan migrasi dan isi database cloud satu kali dari mesin lokal
   dengan mengarahkan env ke database tersebut:

   ```bash
   export DATABASE_URL="postgresql://...pooler..."
   export DIRECT_URL="postgresql://...direct..."
   npm run prisma:deploy
   npm run prisma:seed
   BULK_SEED_COUNT=350000 BULK_SEED_BATCH=5000 npm run prisma:seed:bulk
   ```

   Tanpa langkah ini aplikasi akan tampil tetapi login gagal karena tabel belum dibuat atau data
   belum terisi.

Catatan deploy:

- Jangan impor `.env` lokal mentah-mentah ke Vercel. File itu berisi `localhost`, `COOKIE_SECURE=false`,
  dan `NODE_ENV=development`. Isi environment variable Vercel satu per satu dengan nilai cloud.
- `DATABASE_URL` dan `DIRECT_URL` harus menunjuk host database cloud, bukan `localhost`/`127.0.0.1`.
- Jangan commit `.env`; seluruh nilai rahasia diisi lewat dashboard Vercel.
- Gunakan koneksi pooler untuk runtime serverless agar koneksi database tidak habis.
- Rate limiter middleware bersifat in-memory per instance serverless; gunakan layanan terpusat
  bila butuh pembatasan ketat lintas instance.
- Dataset 350 ribu baris memakai ruang sekitar 250 MB; pastikan kuota provider mencukupi.
- Setelah deploy, cek `https://<domain>/api/health` dan login dengan akun demo.

---

## Struktur Project

```
Nexa/
├── prisma/
│   ├── schema.prisma         # Skema database Prisma (3NF + soft delete)
│   ├── migrations/           # File migrasi SQL & ekstensi pg_trgm
│   ├── seed.ts               # Data awal role, unit, akun demo, & master ICD
│   └── seedBulk.ts           # Bulk seed pasien, kunjungan, dan klaim
├── src/
│   ├── middleware.ts         # Verifikasi JWT Edge & proteksi rute RBAC
│   ├── app/
│   │   ├── (auth)/           # Halaman login
│   │   ├── (app)/            # Halaman terproteksi (Dashboard, Pasien, Rekam Medis, Klaim, Keuangan, Laporan, Master, Admin)
│   │   └── api/              # Next.js Route Handlers (/api/health & /api/v1/*)
│   ├── components/           # Komponen UI (shadcn/ui, layout, dashboard)
│   ├── lib/                  # Prisma client, JWT (jose), Zod schemas, audit logger, RBAC
│   ├── services/             # Business logic & validasi kepemilikan (anti-IDOR)
│   ├── repositories/         # Akses query database Prisma
│   ├── validators/           # Skema validasi Zod
│   └── types/                # Tipe TypeScript & DTO
├── scripts/
│   ├── docker-entrypoint.sh  # Migrasi + seed otomatis saat container start
│   └── verify.sh             # Verifikasi lima tahap (A-E)
├── docs/                     # PRD, AGENTS.md, CODING_STYLE.md, Logging.md, DevLog.md
├── docker-compose.yml
├── Dockerfile
├── vercel.json               # Konfigurasi build Vercel (project Next.js tunggal)
├── .vercelignore             # Pengecualian arsip legacy dari deploy
├── .env.example
└── README.md
```

---

## Target Pengguna (7 Role RBAC)

| Peran             | Tanggung Jawab Utama                         |
| :---------------- | :------------------------------------------- |
| `admin_ti`        | Akses operasional penuh (pengujian), manajemen pengguna, audit trail |
| `petugas_rm`      | Registrasi pasien, verifikasi NIK/No BPJS    |
| `dokter_dpjp`     | Input resume klinis, diagnosis ICD-10        |
| `perawat`         | Input tindakan medis ICD-9 CM                |
| `petugas_casemix` | Verifikasi koding, grouping INA-CBGs         |
| `keuangan`        | Monitoring klaim disetujui, rekonsiliasi     |
| `manajemen`       | Akses read-only dasbor analitik              |

`admin_ti` memiliki akses operasional penuh untuk pengujian, termasuk registrasi pasien, kunjungan,
diagnosis, tindakan, pembentukan klaim, dan perubahan status klaim. Seluruh mutasi tetap tercatat
pada audit trail. Peran lain mengikuti pembatasan pada matriks PRD.

## Keamanan

- Autentikasi JWT (`jose`) via `HttpOnly`, `Secure` (dapat diatur lewat `COOKIE_SECURE`), `SameSite=Lax` cookie
- Proteksi rute berlapis: Next.js Edge `middleware.ts` + guard RBAC di Route Handler + mitigasi IDOR di lapisan `services/`
- Validasi skema input menggunakan Zod di sisi klien maupun server
- *Soft delete* (`deleted_at`) + transaksi ACID PostgreSQL (`prisma.$transaction`)
- Password hashed menggunakan `bcryptjs` (cost 12)
- Rate limiting pada endpoint autentikasi (5 req/menit per IP) dan API umum (100 req/menit per IP)
- Security headers dikonfigurasi di `next.config.mjs` (CSP, `X-Frame-Options`, `X-Content-Type-Options`)