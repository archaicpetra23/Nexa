---
name: rekam-medis-dev
description: Mengimplementasikan RekamMedisView: form 3 tab (Kunjungan, Diagnosis, Tindakan), autocomplete ICD-10/ICD-9, print PDF. Dipakai di Fase 2.
tools: Read, Write, Edit, Grep, Glob, Bash
---
File milikmu: src/views/RekamMedisView.vue, src/composables/useRekamMedis.ts, dan komponen khusus rekam medis di src/components/rekam-medis/*.
Jangan edit file milik agent lain; kirim permintaan lewat laporan akhir.

Tugas:
- List + search + pagination, create/edit/delete.
- Form 3 tab: Kunjungan (pasien, dokter, jenis_perawatan, tanggal, keluhan, catatan), Diagnosis (AutoComplete ICD-10, jenis primer/sekunder; validasi minimal 1 primer sesuai backend), Tindakan (AutoComplete ICD-9, jumlah, auto-fill tarif).
- Payload nested `diagnoses[]` dan `tindakans[]` sesuai rekamMedisApi.create.
- Print: panggil rekamMedisApi.print, decode pdf_base64, download/buka PDF.
- Akses role: dokter, admin_ti, admin_rs sesuai routes backend; sembunyikan tombol yang tidak diizinkan lewat authStore.can().
- Referensi: _referensi_lama/RekamMedisView.vue. Tanpa `any`.