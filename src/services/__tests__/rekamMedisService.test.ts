import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ConflictError, ForbiddenError, NotFoundError } from '@/lib/errors'
import { USER_ROLES, type UserRole } from '@/types'
import type { AuthUser } from '@/types/auth'

vi.mock('@/lib/prisma', () => ({
  prisma: { $transaction: vi.fn() },
}))

vi.mock('@/lib/audit', () => ({
  recordAuditLog: vi.fn(),
}))

vi.mock('@/repositories/rekamMedisRepository', () => ({
  rekamMedisRepository: {
    findById: vi.fn(),
    listVisitorDoctors: vi.fn(),
    findDiagnosisById: vi.fn(),
    findDiagnosisByVisitAndCode: vi.fn(),
    findPrimaryDiagnosis: vi.fn(),
    findTindakanById: vi.fn(),
    findTindakanByVisitAndCode: vi.fn(),
  },
}))

vi.mock('@/repositories/masterRepository', () => ({
  masterRepository: {
    findDiagnosis: vi.fn(),
    findTindakan: vi.fn(),
  },
}))

import { prisma } from '@/lib/prisma'
import { masterRepository } from '@/repositories/masterRepository'
import { rekamMedisRepository } from '@/repositories/rekamMedisRepository'
import { rekamMedisService } from '@/services/rekamMedisService'

const tx = {
  rekamMedis: { create: vi.fn(), update: vi.fn() },
  rekamDiagnosis: { create: vi.fn(), delete: vi.fn() },
  detailTindakan: { create: vi.fn(), update: vi.fn(), delete: vi.fn() },
}

function actor(role: UserRole, id = 7): AuthUser {
  return {
    id_user: id,
    username: `${role}.uji`,
    nama: 'Pengguna Uji',
    profesi: role,
    role,
    id_unit: 1,
    nama_unit: 'Unit Uji',
  }
}

const baseRecord = {
  id_rekam: 10,
  id_dokter: 7,
  tanggal_kunjungan: new Date('2026-01-01T00:00:00.000Z'),
  tanggal_pulang: null as Date | null,
  jenis_perawatan: 'rawat_inap',
  keluhan: 'Demam tinggi',
  catatan: null as string | null,
  pasien: {
    id_pasien: 2,
    nama: 'Pasien Uji',
    nik: '3201010101010001',
    no_bpjs: '0001234567890',
    jenis_kelamin: 'L',
    tanggal_lahir: new Date('1990-01-15T00:00:00.000Z'),
    alamat: 'Jl. Uji',
    no_hp: '081234567890',
  },
  dokter: { id_user: 7, nama: 'dr. Uji', profesi: 'Dokter Umum' },
  diagnosis: [] as Array<{ jenis: string; kode_icd10: string }>,
  tindakan: [] as Array<{ kode_tindakan: string; jumlah: number }>,
  klaim: null as null | { status_klaim: string },
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(prisma.$transaction).mockImplementation(((arg: unknown) => {
    if (typeof arg === 'function') {
      return (arg as (client: typeof tx) => Promise<unknown>)(tx)
    }
    return Promise.all(arg as Array<Promise<unknown>>)
  }) as unknown as typeof prisma.$transaction)
})

describe('kalkulasi length of stay', () => {
  it('menghitung hari rawat inap dari tanggal kunjungan dan pulang', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue({
      ...baseRecord,
      tanggal_pulang: new Date('2026-01-04T00:00:00.000Z'),
    } as never)

    const result = await rekamMedisService.detail(10)
    expect(result.length_of_stay).toBe(3)
  })

  it('mengembalikan null untuk rawat jalan', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue({
      ...baseRecord,
      jenis_perawatan: 'rawat_jalan',
    } as never)

    const result = await rekamMedisService.detail(10)
    expect(result.length_of_stay).toBeNull()
  })
})

describe('aturan diagnosis primer', () => {
  it('menolak dokter yang bukan DPJP penanggung jawab (IDOR)', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue(baseRecord as never)

    await expect(
      rekamMedisService.addDiagnosis(actor(USER_ROLES.DOKTER_DPJP, 8), 10, {
        kode_icd10: 'J18.9',
        jenis: 'primer',
      }),
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(masterRepository.findDiagnosis).not.toHaveBeenCalled()
  })

  it('menolak perawat menetapkan diagnosis', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue(baseRecord as never)

    await expect(
      rekamMedisService.addDiagnosis(actor(USER_ROLES.PERAWAT), 10, {
        kode_icd10: 'J18.9',
        jenis: 'sekunder',
      }),
    ).rejects.toBeInstanceOf(ForbiddenError)
  })

  it('menolak diagnosis primer kedua pada kunjungan yang sama', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue(baseRecord as never)
    vi.mocked(masterRepository.findDiagnosis).mockResolvedValue({
      kode_icd10: 'J18.9',
      nama_diagnosis: 'Pneumonia',
    } as never)
    vi.mocked(rekamMedisRepository.findDiagnosisByVisitAndCode).mockResolvedValue(null)
    vi.mocked(rekamMedisRepository.findPrimaryDiagnosis).mockResolvedValue({ id: 1 } as never)

    await expect(
      rekamMedisService.addDiagnosis(actor(USER_ROLES.DOKTER_DPJP), 10, {
        kode_icd10: 'J18.9',
        jenis: 'primer',
      }),
    ).rejects.toBeInstanceOf(ConflictError)
    expect(tx.rekamDiagnosis.create).not.toHaveBeenCalled()
  })

  it('mengizinkan diagnosis sekunder meski primer sudah ada', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue(baseRecord as never)
    vi.mocked(masterRepository.findDiagnosis).mockResolvedValue({
      kode_icd10: 'E11.9',
      nama_diagnosis: 'Diabetes melitus tipe 2',
    } as never)
    vi.mocked(rekamMedisRepository.findDiagnosisByVisitAndCode).mockResolvedValue(null)
    tx.rekamDiagnosis.create.mockResolvedValue({
      id: 5,
      kode_icd10: 'E11.9',
      jenis: 'sekunder',
      diagnosis: { nama_diagnosis: 'Diabetes melitus tipe 2' },
    })

    const result = await rekamMedisService.addDiagnosis(actor(USER_ROLES.DOKTER_DPJP), 10, {
      kode_icd10: 'E11.9',
      jenis: 'sekunder',
    })

    expect(rekamMedisRepository.findPrimaryDiagnosis).not.toHaveBeenCalled()
    expect(result).toEqual({
      id: 5,
      kode_icd10: 'E11.9',
      nama_diagnosis: 'Diabetes melitus tipe 2',
      jenis: 'sekunder',
    })
  })
})

describe('penguncian rekam medis dengan klaim disetujui', () => {
  it('menolak penambahan diagnosis saat klaim disetujui', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue({
      ...baseRecord,
      klaim: { status_klaim: 'disetujui' },
    } as never)

    await expect(
      rekamMedisService.addDiagnosis(actor(USER_ROLES.DOKTER_DPJP), 10, {
        kode_icd10: 'J18.9',
        jenis: 'sekunder',
      }),
    ).rejects.toBeInstanceOf(ConflictError)
  })

  it('menolak pembaruan kunjungan saat klaim disetujui', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue({
      ...baseRecord,
      klaim: { status_klaim: 'disetujui' },
    } as never)

    await expect(
      rekamMedisService.update(actor(USER_ROLES.DOKTER_DPJP), 10, { keluhan: 'Perbaikan' }),
    ).rejects.toBeInstanceOf(ConflictError)
  })

  it('menolak tindakan saat klaim disetujui', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue({
      ...baseRecord,
      klaim: { status_klaim: 'disetujui' },
    } as never)

    await expect(
      rekamMedisService.addTindakan(actor(USER_ROLES.PERAWAT), 10, {
        kode_tindakan: '87.44',
        jumlah: 1,
      }),
    ).rejects.toBeInstanceOf(ConflictError)
  })
})

describe('akses penuh admin untuk pengujian', () => {
  it('mengizinkan admin menetapkan diagnosis pada rekam dokter lain', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue(baseRecord as never)
    vi.mocked(masterRepository.findDiagnosis).mockResolvedValue({
      kode_icd10: 'J18.9',
      nama_diagnosis: 'Pneumonia',
    } as never)
    vi.mocked(rekamMedisRepository.findDiagnosisByVisitAndCode).mockResolvedValue(null)
    tx.rekamDiagnosis.create.mockResolvedValue({
      id: 6,
      kode_icd10: 'J18.9',
      jenis: 'sekunder',
      diagnosis: { nama_diagnosis: 'Pneumonia' },
    })

    const result = await rekamMedisService.addDiagnosis(actor(USER_ROLES.ADMIN_TI, 99), 10, {
      kode_icd10: 'J18.9',
      jenis: 'sekunder',
    })

    expect(result.id).toBe(6)
  })

  it('mengizinkan admin mencatat tindakan pada rekam dokter lain', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue(baseRecord as never)
    vi.mocked(masterRepository.findTindakan).mockResolvedValue({
      kode_tindakan: '87.44',
      nama_tindakan: 'Foto toraks',
      tarif_standar: 150_000,
    } as never)
    vi.mocked(rekamMedisRepository.findTindakanByVisitAndCode).mockResolvedValue(null)
    tx.detailTindakan.create.mockResolvedValue({
      id_detail: 8,
      kode_tindakan: '87.44',
      jumlah: 1,
      tindakan: { nama_tindakan: 'Foto toraks', tarif_standar: 150_000 },
    })

    const result = await rekamMedisService.addTindakan(actor(USER_ROLES.ADMIN_TI, 99), 10, {
      kode_tindakan: '87.44',
      jumlah: 1,
    })

    expect(result.id_detail).toBe(8)
  })
})

describe('otorisasi tindakan', () => {
  it('menolak dokter mencatat tindakan', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue(baseRecord as never)

    await expect(
      rekamMedisService.addTindakan(actor(USER_ROLES.DOKTER_DPJP), 10, {
        kode_tindakan: '87.44',
        jumlah: 1,
      }),
    ).rejects.toBeInstanceOf(ForbiddenError)
  })

  it('menolak penghapusan tindakan milik kunjungan lain', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue(baseRecord as never)
    vi.mocked(rekamMedisRepository.findTindakanById).mockResolvedValue({ id_detail: 3, id_rekam: 99 } as never)

    await expect(
      rekamMedisService.removeTindakan(actor(USER_ROLES.PERAWAT), 10, 3),
    ).rejects.toBeInstanceOf(NotFoundError)
    expect(tx.detailTindakan.delete).not.toHaveBeenCalled()
  })
})
