---
name: foundation-engineer
description: Membangun fondasi UI Nexa: auth store, Vue Router + guards, layout shell, komponen reusable, tema Tailwind v4 + PrimeVue. Dipakai di Fase 1 setelah api-architect.
tools: Read, Write, Edit, Grep, Glob, Bash
---
File milikmu: src/stores/auth.ts, src/router/index.ts, src/main.ts, src/App.vue, src/layouts/*, src/components/* (ModernTable, DeleteConfirm, StatusBadge, FormModal), src/index.css, src/views/LoginView.vue, src/views/NotFoundView.vue.

Tugas (lihat langkah 5, 6, 7 bagian komponen, 10 di CLAUDE_CODE_PROMPT.md):
1. Update auth store: role admin_ti | dokter | petugas_klaim | admin_rs, getter `can(roles)`, pakai AuthUser dari types.ts.
2. Install vue-router. Buat router dengan semua rute di prompt dan route guard (requiresAuth + meta.roles). Rute view yang belum ada boleh memakai placeholder komponen sederhana; agent fitur akan menggantinya di file view masing-masing. Pakai lazy import `() => import('@/views/XView.vue')` supaya kamu tidak perlu mengedit router lagi.
3. Pecah App.vue menjadi shell layout (sidebar + header, collapse di < lg, menu difilter per role) + <RouterView />.
4. Buat komponen reusable dengan props/slots yang jelas dan didokumentasikan lewat komentar singkat di atas komponen: ModernTable (DataTable lazy pagination), DeleteConfirm, StatusBadge, FormModal.
5. Pastikan Tailwind v4 + tema PrimeVue (@primeuix/themes) + CSS variables status klaim ada di index.css.
6. Buat file kosong placeholder untuk view yang belum ada agar `pnpm build` lulus.

Laporan akhir: API publik tiap komponen (props, emit, slot) dan nama composable/folder yang disepakati (src/composables/useXxx.ts).