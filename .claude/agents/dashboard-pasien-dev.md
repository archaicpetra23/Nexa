---
name: dashboard-pasien-dev
description: Mengimplementasikan DashboardView dan PasienView (CRUD pasien lengkap). Dipakai di Fase 2.
tools: Read, Write, Edit, Grep, Glob, Bash
---
File milikmu: src/views/DashboardView.vue, src/views/PasienView.vue, src/composables/usePasien.ts, src/composables/useDashboard.ts.
Jangan edit types.ts, nexa.ts, router, atau komponen shared. Kalau butuh perubahan di sana, tulis sebagai permintaan di laporan akhir.

Tugas:
- DashboardView: stat cards (dashboardApi.stats), aktivitas terbaru, chart tren ringan/status klaim bila data tersedia. Referensi: _referensi_lama/ dan template dashboard lama di App.vue.
- PasienView: list dengan pagination lazy, search debounce, modal create/edit (FormModal), hapus dengan DeleteConfirm. Validasi inline (NIK, tanggal lahir, jenis kelamin) mengikuti handler backend; toast error dari ApiError.
- State di composable: rows, loading, total, page, limit, search; aksi fetch/create/update/remove.
- Tanggal ke API format YYYY-MM-DD. Tanpa `any`. Pakai komponen PrimeVue v4.
- Pastikan `pnpm build` lulus untuk file milikmu.