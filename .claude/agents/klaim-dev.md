---
name: klaim-dev
description: Mengimplementasikan KlaimView: create klaim dengan CBGS auto tarif, state machine status, hapus hanya draft. Dipakai di Fase 2.
tools: Read, Write, Edit, Grep, Glob, Bash
---
File milikmu: src/views/KlaimView.vue, src/composables/useKlaim.ts, komponen khusus klaim di src/components/klaim/*.
Jangan edit file milik agent lain; kirim permintaan lewat laporan akhir.

Tugas:
- List klaim dengan filter status, search, pagination; StatusBadge untuk status.
- Create: pilih rekam medis, Select CBGS, nominal terisi otomatis dari tarif CBGS.
- Ubah status lewat dropdown dinamis berdasarkan ALLOWED_TRANSITIONS (utils/klaimValidation.ts); alasan_pending_tolak wajib untuk pending/ditolak.
- Hapus hanya untuk status draft.
- Akses role: petugas_klaim, admin_ti sesuai backend; verifikasi dengan routes.go.
- Tanpa `any`; toast error dari ApiError.