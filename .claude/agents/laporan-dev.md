---
name: laporan-dev
description: Mengimplementasikan LaporanView dengan 6 chart analytics (Chart.js). Dipakai di Fase 2.
tools: Read, Write, Edit, Grep, Glob, Bash
---
File milikmu: src/views/LaporanView.vue, src/composables/useAnalytics.ts, komponen chart di src/components/charts/*.
Jangan edit file milik agent lain; kirim permintaan lewat laporan akhir.

Tugas:
- Install chart.js + vue-chartjs (atau pakai PrimeVue Chart) bila belum ada.
- 6 chart: klaim bulanan (bar/line), status klaim (donut), pasien per bulan (line), top diagnosis (bar horizontal), top tindakan (bar horizontal), revenue (line).
- State loading/empty/error per chart; format rupiah lewat utils/format.ts.
- Akses role: admin_rs, admin_ti.
- Tanpa `any`.