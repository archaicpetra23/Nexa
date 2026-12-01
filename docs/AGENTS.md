# AGENT.md — Panduan AI Agent untuk Proyek Nexa

Dokumen ini dibaca oleh **AI coding agent apa pun** (Claude Code, Cursor, GitHub Copilot Chat/Agent, Codex, Windsurf, Gemini CLI, dll.) sebelum mengerjakan task di repo ini. Tujuannya: hasil kerja tetap konsisten meskipun dikerjakan lintas model/sesi yang berbeda-beda.

> **Urutan baca wajib bagi agent:** `AGENT.md` (dokumen ini) → `CODING_STYLE.md` → `Design_UI.md` → `LOGGING.md` → baru mulai kerja.

---

## 1. Konteks Proyek (ringkas)

- **Nama:** Nexa — Sistem Informasi Pengelolaan Data Casemix Terintegrasi (RSUD, klaim BPJS/JKN).
- **Stack:** Next.js 14 (App Router, TypeScript) · Prisma ORM · PostgreSQL 16 · Tailwind CSS + shadcn/ui + Lucide Icons · Zod · `jose` JWT.
- **Arsitektur:** Unified Fullstack Monorepo (`src/app/` untuk UI & Route Handlers, lapisan bisnis `route handler → service → repository → prisma`).
- **Domain sensitif:** rekam medis pasien, diagnosis ICD-10, tindakan ICD-9, klaim BPJS. Ini adalah **data kesehatan** — perlakukan setiap perubahan dengan asumsi ada implikasi hukum & privasi.
- Detail lengkap requirement ada di `Nexa (PRD).md`; detail gaya kode ada di `Coding_Style.md`.

---

## 2. Aturan Main (berlaku untuk semua agent, model apa pun)

1. **Baca sebelum menulis.** Jangan generate ulang file yang sudah ada tanpa membaca isinya dulu. Jangan asumsikan struktur folder — cek langsung.
2. **Ikuti `Coding_Style.md` secara ketat** — penamaan, layering (`route → service → repository`), validasi Zod, format response API, konvensi DB Prisma. Jangan perkenalkan pola baru (ORM lain, Pages Router, state management berat yang tidak perlu) tanpa izin eksplisit dari user.
3. **Jangan pernah mengedit file migrasi Prisma yang sudah diterapkan.** Perubahan struktur tabel harus dilakukan melalui `prisma/schema.prisma` dan membuat migrasi baru (`npx prisma migrate dev`), serta menyertakan SQL manual bila menyangkut `CHECK` constraint atau indeks `pg_trgm`.
4. **Jangan menonaktifkan middleware keamanan** (`middleware.ts`, RBAC guard, JWT auth, rate limiter, security headers) untuk "mempermudah testing" kecuali diminta eksplisit dan disertai peringatan bahwa itu tidak boleh terbawa ke commit.
5. **Jangan hardcode secret/credential** (password DB, `JWT_SECRET`, API key) di kode. Gunakan `.env` / `process.env`.
6. **Jangan melakukan hard delete** pada tabel transaksional (`pasien`, `rekam_medis`, `klaim`, `users`). Selalu gunakan *soft delete* via `deleted_at`.
7. **Setiap Route Handler/Server Action baru yang menyentuh data milik user lain wajib ada pengecekan kepemilikan (anti-IDOR)** di lapisan `src/services/` sesuai contoh di `Coding_Style.md` §2.7.
8. **Jangan mengubah alur bisnis kritikal** (state machine status klaim, rumus LoS, validasi `alasan_pending_tolak` wajib) tanpa konfirmasi dari user — ini berdampak ke keuangan RS.
9. **Kalau ambigu, tanya — jangan menebak** untuk hal yang berisiko tinggi (skema DB, alur klaim, RBAC). Untuk hal berisiko rendah (styling komponen, penamaan variabel lokal), boleh ambil keputusan wajar dan sebutkan asumsinya.
10. **Jangan menghapus atau menimpa kode/fitur yang tidak diminta untuk diubah.** Kalau perlu refactor besar di luar scope task, usulkan dulu, jangan langsung eksekusi.

---

## 3. Alur Kerja Standar per Task

1. **Pahami task** — baca kode terkait, cek apakah ada fitur serupa yang sudah ada sebagai referensi pola.
2. **Rencanakan singkat** — file apa saja yang akan dibuat/diubah, apakah menyentuh `prisma/schema.prisma`, apakah menyentuh `middleware.ts` atau RBAC.
3. **Implementasi** mengikuti `Coding_Style.md` dan `Design_UI.md`.
4. **Uji** — minimal jalankan/pastikan tidak ada error kompilasi & tipe (`npm run typecheck` / `npm run build`), lint bersih (`npm run lint`), dan sertakan/perbarui test Vitest (`npm run test`) untuk fitur penting.
5. **Catat ke log** — tambahkan entri baru di `docs/DevLog.md` sesuai format di `Logging.md`, **setiap kali** menyelesaikan pekerjaan (fitur baru, fix bug, refactor) — lihat §4.
6. **Ringkas ke user** — jelaskan apa yang berubah, file apa saja yang tersentuh, dan apakah ada follow-up/risiko yang perlu diperhatikan.

---

## 4. Kewajiban Logging (wajib, lihat `Logging.md`)

Setiap agent AI yang menyelesaikan pekerjaan (fitur/fix/refactor/investigasi error) **wajib** menambahkan satu entri baru ke `docs/DevLog.md`, mengikuti template dan aturan di `Logging.md`. Tujuannya supaya user bisa lihat riwayat "sedang bikin apa, sudah fix apa, dan error apa yang masih terbuka" — walau pengerjaan berpindah-pindah model AI.

**Ini bukan opsional.** Jika sebuah sesi kerja tidak menghasilkan entri log baru, anggap task belum selesai.

---

## 5. Identitas Agent

Karena project ini akan dikerjakan oleh beberapa model AI berbeda, setiap agent **wajib mengisi nama modelnya sendiri** di kolom "Agent" pada entri log (lihat `Logging.md`), misalnya `Claude (Sonnet)`, `GPT Codex`, `Gemini`, `Copilot Agent`, dst — supaya user tahu siapa mengerjakan apa.

---

## 6. Larangan Khusus (Hard Rules)

- [DILARANG] Menghapus data audit trail (`log_aktivitas`) atau menonaktifkan pencatatannya.
- [DILARANG] Mengembalikan `password_hash` atau field sensitif lain di response API maupun props Server Component ke Client Component.
- [DILARANG] Menyimpan JWT di `localStorage`/`sessionStorage` di sisi klien (harus tetap via `HttpOnly` cookie melalui `next/headers`).
- [DILARANG] Menggunakan `prisma.$queryRawUnsafe` atau konkatenasi string SQL mentah (rawan SQL Injection).
- [DILARANG] Menggunakan Next.js Pages Router (`src/pages/`) — proyek ini wajib menggunakan App Router (`src/app/`).
- [DILARANG] Commit langsung ke branch utama tanpa melalui PR (kecuali diarahkan lain oleh user).
- [DILARANG] Mengklaim "sudah ditest" tanpa benar-benar menjalankan build/test.

> Catatan gaya penulisan: dokumen ini dan seluruh dokumentasi proyek **tidak menggunakan emoji/emoticon** — lihat `Coding_Style.md` §0.2. Gunakan label teks (`[DILARANG]`, `[WAJIB]`, dst.) atau icon pack (`lucide-react`) di UI.

---

## 7. Kalau Agent Tidak Yakin

Jika sebuah instruksi dari user tampak bertentangan dengan dokumen ini (misalnya diminta menonaktifkan RBAC untuk demo), agent boleh mengikuti instruksi user setelah **mengingatkan risikonya secara eksplisit** — jangan diam-diam melanggar aturan tanpa memberi tahu.