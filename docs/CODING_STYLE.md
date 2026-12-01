# Coding Style Guide — Nexa (Casemix Management System)

Dokumen ini menjadi rujukan gaya penulisan kode untuk seluruh kontributor proyek **Nexa**, yang dibangun di atas **Next.js 14 (App Router, TypeScript)**, **Prisma ORM**, dan **PostgreSQL 16**. Tujuannya: konsistensi, keamanan (OWASP Top 10), *type-safety*, dan kemudahan maintenance jangka panjang oleh tim RSUD.

---

## 0. Dokumen Wajib Dibaca Sebelum Mulai Kerja

Setiap kontributor — **terutama AI coding agent** (Claude, Copilot, Codex, Cursor, Gemini, dll.) — **wajib membaca dokumen berikut secara berurutan sebelum menyentuh kode**:

1. **`Agent.md`** — aturan main untuk AI agent: apa yang boleh/tidak boleh dilakukan, alur kerja per task, kewajiban logging.
2. **`Coding_Style.md`** (dokumen ini) — standar penulisan kode, arsitektur Next.js App Router, keamanan, konvensi Prisma/DB.
3. **`Design_UI.md`** — spesifikasi desain UI: color palette, tipografi, layout, spesifikasi komponen (sidebar, tombol, badge status, table, form), motion, dan aksesibilitas. **Wajib dirujuk untuk setiap pekerjaan frontend** — jangan menebak warna/spacing/typeface sendiri.
4. **`Logging.md`** — format wajib untuk mencatat pekerjaan ke `docs/DevLog.md`.
5. **`docs/DevLog.md`** — baca beberapa entri terakhir untuk tahu konteks pekerjaan sebelumnya sebelum mulai task baru.

---

## 0.1 Prinsip Umum

1. **Konsistensi > Preferensi Pribadi.** Ikuti pola yang sudah ada di codebase, bukan gaya pribadi.
2. **Explicit & Type-Safe.** Hindari `any` di TypeScript dan hindari "magic value"; gunakan `enum` atau konstanta `as const` untuk status (`draft`, `pending`, `disetujui`, `ditolak`) dan role.
3. **Fail Safe, Fail Loud.** Error tidak boleh ditelan diam-diam (`catch {}` kosong dilarang).
4. **Security by Default.** Setiap Route Handler / Server Action baru wajib melewati checklist RBAC + IDOR + validasi Zod sebelum merge.
5. Semua kode, komentar teknis, nama variabel/fungsi ditulis **Bahasa Inggris**. Istilah domain medis/BPJS yang sudah baku (`icd10`, `cbgs`, `dpjp`, `bpjs`) boleh dipertahankan apa adanya.
6. **Dilarang menggunakan emoji/emoticon** di kode, komentar, commit message, UI, maupun dokumentasi (`.md`) proyek ini — lihat aturan detail di §0.2.

---

## 0.2 Kebijakan Ikon (Tanpa Emoji)

- **Emoji/emoticon Unicode dilarang** di seluruh bagian proyek: kode, commit message, log (`DevLog.md`), komentar PR, maupun UI aplikasi. Ini termasuk simbol status seperti ✅ ❌ 🐛 ⚠️ dan sejenisnya.
- **Alasan:** konsistensi visual (*clinical look*), rendering emoji tidak konsisten antar OS/browser, dan menghindari kesan tidak profesional pada sistem rekam medis rumah sakit.
- **Sebagai gantinya:**
  - **UI Aplikasi:** Gunakan **`lucide-react`** secara eksklusif untuk seluruh ikon antarmuka — status, tombol, navigasi, badge.
  - **Dokumentasi (`.md`):** Gunakan **label teks** (`[SUKSES]`, `[GAGAL]`, `[TERBUKA]`, `[PERINGATAN]`) atau badge Markdown — bukan emoji Unicode.

---

## 1. Struktur Direktori (Next.js 14 App Router)

```
nexa-casemix/
├── prisma/
│   ├── schema.prisma           # Skema database Prisma
│   ├── migrations/             # File migrasi SQL
│   └── seed.ts                 # Seeder awal
└── src/
    ├── middleware.ts           # Edge JWT verification & route RBAC
    ├── app/                    # Routing halaman (RSC) & Route Handlers (API)
    │   ├── (auth)/
    │   ├── (dashboard)/
    │   └── api/v1/
    ├── components/
    │   ├── ui/                 # Primitif shadcn/ui
    │   ├── layout/             # AppShell, Sidebar, Topbar
    │   └── shared/             # Komponen domain reusable (StatusBadge, IcdAutocomplete, DataTable)
    ├── hooks/                  # Custom hooks (useDebounceSearch)
    ├── lib/                    # Prisma client, JWT (jose), Zod schemas, error classes, audit logger
    ├── services/               # Business logic + validasi kepemilikan (IDOR)
    ├── repositories/           # Akses database murni via Prisma (tanpa business logic)
    └── types/                  # TypeScript types & DTOs
```

**Aturan lapisan:**
* **API Route Handlers (`src/app/api/v1/.../route.ts`)** → memvalidasi input via Zod, mengecek sesi/role, lalu memanggil **`services/`**. Handler **tidak boleh** memanggil `prisma` atau `repositories/` secara langsung.
* **Server Components (`page.tsx` / `layout.tsx`)** → boleh memanggil **`services/`** secara langsung untuk *server-side data fetching* awal (menghindari round-trip HTTP ke diri sendiri).
* **Repositories (`src/repositories/`)** → hanya berisi query Prisma murni tanpa aturan bisnis (validasi `alasan_pending_tolak` wajib berada di `services/`, bukan di `repositories/`).

---

## 2. Backend & Server Layer (TypeScript, Route Handlers, Prisma)

### 2.1 Format & Linting
- Wajib lolos `eslint` (`next/core-web-vitals` + `@typescript-eslint`), `prettier`, dan `tsc --noEmit` tanpa error.
- Gunakan `import type` saat mengimpor tipe/interface TypeScript agar tidak membebani bundle klien.

### 2.2 Penamaan
| Elemen | Konvensi | Contoh |
| :--- | :--- | :--- |
| File Route Handler | `route.ts` | `src/app/api/v1/klaim/route.ts` |
| File Page / Layout | `page.tsx`, `layout.tsx` | `src/app/(dashboard)/pasien/page.tsx` |
| Service & Repository | camelCase dengan sufiks | `klaimService.ts`, `pasienRepository.ts` |
| Zod Schema | camelCase + `Schema` | `createPasienSchema`, `updateKlaimStatusSchema` |
| Type / DTO | PascalCase | `CreatePasienInput`, `KlaimResponseDTO` |
| Konstanta status & role | `UPPER_SNAKE_CASE` / `as const` | `KLAIM_STATUS.DRAFT`, `USER_ROLES.DOKTER_DPJP` |
| Variabel & fungsi | camelCase, verb di depan fungsi | `createPasien`, `validateNik`, `isSubmitting` |

### 2.3 Pemisahan Entitas Prisma & DTO Response
- Jangan mengembalikan objek hasil query Prisma mentah ke klien jika model mengandung field sensitif (mis. `password_hash` pada `User`).
- Gunakan fungsi mapper atau DTO eksplisit sebelum dikirim via `NextResponse.json()` atau diteruskan sebagai props ke Client Component.

```typescript
export interface UserResponseDTO {
  id_user: number
  nama: string
  username: string
  profesi: string
  role: string
  unit: string
}
```

### 2.4 Error Handling Terstandar
- Gunakan custom error class terpusat di `src/lib/errors.ts` (`AppError`, `NotFoundError`, `ForbiddenError`, `ValidationError`, `ConflictError`) dan helper pembungkus handler (`withErrorHandler`) agar HTTP status code konsisten serta tidak membocorkan *stack trace* atau pesan error mentah Prisma ke klien.

```typescript
export class ForbiddenError extends AppError {
  constructor(message = 'Akses ditolak') {
    super(message, 403)
  }
}
```

### 2.5 Transaksi & Integritas Data (Prisma)
- Operasi yang menyentuh >1 tabel (mis. buat/update klaim + tulis `log_aktivitas`) **wajib** dibungkus dalam `prisma.$transaction(async (tx) => { ... })`.
- Soft delete **wajib** mengisi kolom `deleted_at: new Date()`. **Dilarang** memanggil `prisma.<model>.delete()` atau `deleteMany()` pada tabel transaksional (`pasien`, `rekam_medis`, `klaim`, `users`). Pastikan seluruh query baca menyertakan filter `deleted_at: null`.

### 2.6 Audit Trail
- Setiap fungsi mutasi pada `src/services/` yang melakukan `INSERT`, `UPDATE`, atau `DELETE` pada data sensitif wajib memanggil helper `recordAuditLog(tx, { userId, table, action, recordId })` di dalam transaksi yang sama.

### 2.7 Keamanan (wajib per endpoint baru)
1. Pastikan rute tercakup di `src/middleware.ts` untuk verifikasi JWT cookie.
2. Di awal Route Handler, validasi sesi & role menggunakan helper `requireAuth(request, allowedRoles)`.
3. Validasi seluruh body dan query parameter menggunakan `.safeParse()` dari **Zod** sebelum diteruskan ke service.
4. Di lapisan `services/`, validasi kepemilikan data sebelum mutasi (anti-IDOR):
   ```typescript
   if (rekam.id_dokter !== currentUser.id_user && currentUser.role !== 'admin_ti') {
     throw new ForbiddenError('Anda tidak memiliki izin mengubah rekam medis ini')
   }
   ```
5. Password **hanya** diproses via `bcryptjs` dengan cost minimal 12.
6. Untuk pencarian trigram (`pg_trgm`), gunakan `prisma.$queryRaw` dengan *tagged template literal* berparameter — **dilarang** menggunakan `$queryRawUnsafe`.

---

## 3. Frontend Layer (Next.js App Router, React 18, shadcn/ui)

### 3.1 Server Components vs Client Components
- **Default adalah Server Component.** Jangan menambahkan direktif `'use client'` di paling atas file kecuali komponen tersebut membutuhkan interaktivitas browser (`useState`, `useEffect`, event handler `onClick`/`onChange`, atau akses Web API).
- Dorong `'use client'` serendah mungkin ke komponen daun (*leaf components*), misalnya form input, modal dialog, atau tabel interaktif, sementara `page.tsx` tetap mengambil data awal di server.

### 3.2 Penamaan & Struktur Komponen React
| Elemen | Konvensi | Contoh |
| :--- | :--- | :--- |
| File komponen | PascalCase `.tsx` | `PasienForm.tsx`, `StatusBadge.tsx` |
| Custom hook | camelCase, prefiks `use` | `useDebounceSearch.ts` |
| Props interface | `<NamaKomponen>Props` | `interface StatusBadgeProps` |

Urutan di dalam Client Component: hooks router/context → state (`useState`) → ref (`useRef`) → memo/computed (`useMemo`) → effects (`useEffect`) → event handlers → JSX return.

### 3.3 Fetching & Mutasi Data di Klien
- Untuk interaksi klien (pencarian autocomplete, filter dinamis, submit form), gunakan fungsi terpusat di `src/lib/apiClient.ts` (wrapper `fetch` dengan `credentials: 'include'`) atau Server Actions yang telah divalidasi Zod.
- Setelah mutasi berhasil, panggil `router.refresh()` agar data Server Component di halaman terkait ikut diperbarui secara otomatis.

### 3.4 Autocomplete & Debounce
- Semua input pencarian ICD-10 / ICD-9 CM **wajib** memakai hook `useDebounceSearch` dengan delay **300ms** dan `AbortController` untuk membatalkan request sebelumnya yang belum selesai.

### 3.5 Role-Based Rendering
- Render menu navigasi sidebar dilakukan di Server Component (`src/app/(dashboard)/layout.tsx`) berdasarkan role user dari JWT cookie. Jangan mengandalkan penyembunyian CSS di klien sebagai kontrol akses.

### 3.6 Styling & Design Tokens
- Seluruh keputusan visual (warna, tipografi, spacing, radius, layout, komponen) **wajib mengikuti `Design_UI.md`**.
- Design tokens didefinisikan di `src/app/globals.css` (CSS variables) dan dipetakan ke `tailwind.config.ts` (`theme.extend`). **Jangan** melakukan hardcode kode warna hex berulang di dalam class komponen.
- Badge status klaim wajib menggunakan komponen terpusat `<StatusBadge />` yang menampilkan **ikon `lucide-react` + label teks** sesuai aturan di `Design_UI.md` §5.

---

## 4. Format Response API (kontrak wajib)

Semua Route Handler di `src/app/api/v1/` mengembalikan bentuk JSON seragam ini:

```json
{
  "success": true,
  "message": "Deskripsi status operasi",
  "data": {}
}
```

- `success: false` untuk error, `data` bernilai `null`, `message` **harus** ramah pengguna (bukan pesan error Prisma/PostgreSQL mentah).
- Untuk list dengan pagination, `data` berisi `{ "items": [...], "total": 0, "page": 1, "limit": 10 }`.

---

## 5. Konvensi Endpoint REST (Next.js App Router)

- Penamaan folder/path: `kebab-case`, plural noun, versi eksplisit (`src/app/api/v1/rekam-medis/route.ts`).
- Parameter dinamis menggunakan kurung siku: `[id]` (`src/app/api/v1/pasien/[id]/route.ts`).
- Export named function sesuai HTTP method: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`.
- Filter & pagination via URL `searchParams` (`?search=&page=&limit=`).

---

## 6. Konvensi Database (PostgreSQL 16 + Prisma)

- Model di `prisma/schema.prisma` menggunakan PascalCase singular (`Pasien`, `RekamMedis`), namun wajib dipetakan ke nama tabel dan kolom `snake_case` Bahasa Indonesia menggunakan `@@map("...")` dan `@map("...")` agar 100% sesuai DDL pada PRD §7.
- Primary key: `id_<nama_tabel_singular>` (`id_pasien`, `id_klaim`), `@id @default(autoincrement())`.
- Timestamp wajib: `created_at` (`@default(now())`), `updated_at` (`@updatedAt`), `deleted_at` (`DateTime?`).
- Constraint `CHECK` (seperti `chk_alasan_pending_tolak` dan `chk_tanggal_pulang`) serta indeks GIN trigram (`idx_trgm_diagnosis_nama`) ditambahkan di file SQL migrasi Prisma (`npx prisma migrate dev --create-only`).

---

## 7. Git Commit Convention

Gunakan **Conventional Commits**:

```
<type>(<scope>): <deskripsi singkat>

feat(klaim): tambah route handler transisi status klaim
fix(auth): perbaiki validasi cookie httponly di middleware
refactor(pasien): pisahkan validasi nik ke pasienService
docs(prd): perbarui spesifikasi arsitektur ke nextjs 14
```

Tipe yang dipakai: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `security`.

---

## 8. Testing (Vitest)

- **Service & Business Rule Tests:** Unit test untuk lapisan `src/services/` (validasi `alasan_pending_tolak`, aturan 1 diagnosis primer, kalkulasi LoS, cek kepemilikan/IDOR) menggunakan **Vitest** dengan mock repository.
- **API & Validation Tests:** Pengujian skema Zod dan Route Handler untuk alur sukses (200/201) serta skenario penolakan otorisasi/validasi (401/403/422).
- **UI Component Tests:** Minimal pengujian komponen kritikal (form pasien, transisi status klaim, `IcdAutocomplete`) menggunakan Vitest + React Testing Library.

---

## 9. Checklist Sebelum Pull Request

- [ ] `Agent.md`, `Design_UI.md`, dan `Logging.md` sudah dibaca sebelum mulai kerja.
- [ ] Komponen frontend baru mengikuti token warna/tipografi/spacing di `Design_UI.md`.
- [ ] `npm run lint`, `npm run typecheck`, dan `npm run test` lulus tanpa error.
- [ ] Route Handler baru sudah divalidasi dengan Zod, dicek RBAC, serta divalidasi kepemilikannya (IDOR) di `services/`.
- [ ] Operasi multi-tabel dibungkus `prisma.$transaction`.
- [ ] Mutasi data sensitif tercatat ke `log_aktivitas`.
- [ ] Tidak ada `console.log` debug atau `any` tanpa alasan jelas tersisa.
- [ ] Response API mengikuti format standar §4.
- [ ] Tidak ada emoji/emoticon di kode, komentar, UI, atau dokumentasi — gunakan `lucide-react` atau label teks.
- [ ] Entri baru sudah ditambahkan ke `docs/DevLog.md` sesuai format `Logging.md`.