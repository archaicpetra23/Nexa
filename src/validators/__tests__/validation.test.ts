import { describe, expect, it } from 'vitest'
import { klaimCreateSchema, klaimStatusSchema } from '@/validators/klaim'
import { pasienCreateSchema } from '@/validators/pasien'

describe('klaimStatusSchema', () => {
  it('menerima status disetujui tanpa alasan', () => {
    const result = klaimStatusSchema.safeParse({ status_klaim: 'disetujui' })
    expect(result.success).toBe(true)
  })

  it('mewajibkan alasan minimal 5 karakter untuk pending', () => {
    const result = klaimStatusSchema.safeParse({
      status_klaim: 'pending',
      alasan_pending_tolak: 'ok',
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(['alasan_pending_tolak'])
    }
  })

  it('mewajibkan alasan untuk ditolak', () => {
    const result = klaimStatusSchema.safeParse({ status_klaim: 'ditolak' })
    expect(result.success).toBe(false)
  })

  it('menerima pending dengan alasan yang memadai', () => {
    const result = klaimStatusSchema.safeParse({
      status_klaim: 'pending',
      alasan_pending_tolak: 'Berkas laboratorium belum lengkap',
    })
    expect(result.success).toBe(true)
  })

  it('menolak status klaim yang tidak dikenal', () => {
    const result = klaimStatusSchema.safeParse({ status_klaim: 'lunas' })
    expect(result.success).toBe(false)
  })
})

describe('klaimCreateSchema', () => {
  it('mengubah id_rekam menjadi angka', () => {
    const result = klaimCreateSchema.parse({ id_rekam: '12', kode_cbgs: 'I-4-10-I' })
    expect(result.id_rekam).toBe(12)
  })

  it('menolak kode CBGs kosong', () => {
    const result = klaimCreateSchema.safeParse({ id_rekam: 1, kode_cbgs: '  ' })
    expect(result.success).toBe(false)
  })
})

describe('pasienCreateSchema', () => {
  const valid = {
    nik: '3201010101010001',
    no_bpjs: '0001234567890',
    nama: 'Pasien Uji',
    tanggal_lahir: '1990-01-15',
    jenis_kelamin: 'L',
    alamat: 'Jl. Uji No. 1',
    no_hp: '081234567890',
  }

  it('menerima data pasien yang valid', () => {
    expect(pasienCreateSchema.safeParse(valid).success).toBe(true)
  })

  it('menolak NIK yang bukan 16 digit', () => {
    const result = pasienCreateSchema.safeParse({ ...valid, nik: '123' })
    expect(result.success).toBe(false)
  })

  it('menolak nomor BPJS yang bukan 13 digit', () => {
    const result = pasienCreateSchema.safeParse({ ...valid, no_bpjs: '12345' })
    expect(result.success).toBe(false)
  })

  it('menolak tanggal lahir di masa depan', () => {
    const future = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)
    const result = pasienCreateSchema.safeParse({ ...valid, tanggal_lahir: future })
    expect(result.success).toBe(false)
  })

  it('mengubah string kosong opsional menjadi null', () => {
    const result = pasienCreateSchema.parse({ ...valid, no_bpjs: '', no_hp: '' })
    expect(result.no_bpjs).toBeNull()
    expect(result.no_hp).toBeNull()
  })

  it('menolak jenis kelamin selain L atau P', () => {
    const result = pasienCreateSchema.safeParse({ ...valid, jenis_kelamin: 'X' })
    expect(result.success).toBe(false)
  })
})
