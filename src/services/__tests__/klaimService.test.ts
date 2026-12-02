import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ConflictError, ForbiddenError, ValidationError } from '@/lib/errors'
import { USER_ROLES, type UserRole } from '@/types'
import type { AuthUser } from '@/types/auth'

vi.mock('@/lib/prisma', () => ({
  prisma: { $transaction: vi.fn() },
}))

vi.mock('@/lib/audit', () => ({
  recordAuditLog: vi.fn(),
}))

vi.mock('@/repositories/klaimRepository', () => ({
  klaimRepository: {
    findById: vi.fn(),
    list: vi.fn(),
    findByStatus: vi.fn(),
  },
}))

vi.mock('@/repositories/rekamMedisRepository', () => ({
  rekamMedisRepository: { findById: vi.fn() },
}))

vi.mock('@/repositories/masterRepository', () => ({
  masterRepository: { findTarif: vi.fn() },
}))

import { prisma } from '@/lib/prisma'
import { klaimRepository } from '@/repositories/klaimRepository'
import { masterRepository } from '@/repositories/masterRepository'
import { rekamMedisRepository } from '@/repositories/rekamMedisRepository'
import { CLAIM_TRANSITIONS, klaimService } from '@/services/klaimService'

const tx = {
  klaim: {
    create: vi.fn(),
    update: vi.fn(),
  },
}

function actor(role: UserRole, id = 5): AuthUser {
  return {
    id_user: id,
    username: `${role}.uji`,
    nama: 'Petugas Uji',
    profesi: role,
    role,
    id_unit: 1,
    nama_unit: 'Casemix',
  }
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

describe('CLAIM_TRANSITIONS', () => {
  it('sesuai state machine yang disetujui', () => {
    expect(CLAIM_TRANSITIONS).toEqual({
      draft: ['pending', 'disetujui', 'ditolak'],
      pending: ['draft', 'disetujui', 'ditolak'],
      ditolak: ['draft', 'pending'],
      disetujui: [],
    })
  })

  it('menjadikan disetujui sebagai status terminal', () => {
    expect(CLAIM_TRANSITIONS.disetujui).toHaveLength(0)
  })
})

describe('klaimService.create', () => {
  it('menolak role selain petugas casemix dan admin', async () => {
    await expect(
      klaimService.create(actor(USER_ROLES.KEUANGAN), { id_rekam: 1, kode_cbgs: 'I-4-10-I' }),
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(rekamMedisRepository.findById).not.toHaveBeenCalled()
  })

  it('mengizinkan admin membentuk berkas klaim', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue({
      id_rekam: 1,
      klaim: null,
      diagnosis: [{ jenis: 'primer', kode_icd10: 'J18.9' }],
    } as never)
    vi.mocked(masterRepository.findTarif).mockResolvedValue({
      kode_cbgs: 'I-4-10-I',
      deskripsi: 'Pneumonia ringan',
      tarif: 1_500_000,
    } as never)
    tx.klaim.create.mockResolvedValue({
      id_klaim: 12,
      status_klaim: 'draft',
      kode_cbgs: 'I-4-10-I',
      nominal_klaim: 1_500_000,
    })

    const result = await klaimService.create(actor(USER_ROLES.ADMIN_TI, 2), {
      id_rekam: 1,
      kode_cbgs: 'I-4-10-I',
    })

    expect(tx.klaim.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ id_petugas_casemix: 2, status_klaim: 'draft' }),
    })
    expect(result.id_klaim).toBe(12)
  })

  it('menolak rekam medis tanpa diagnosis primer', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue({
      id_rekam: 1,
      klaim: null,
      diagnosis: [],
    } as never)

    await expect(
      klaimService.create(actor(USER_ROLES.PETUGAS_CASEMIX), { id_rekam: 1, kode_cbgs: 'I-4-10-I' }),
    ).rejects.toBeInstanceOf(ValidationError)
    expect(masterRepository.findTarif).not.toHaveBeenCalled()
  })

  it('menolak rekam medis yang sudah memiliki klaim', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue({
      id_rekam: 1,
      klaim: { id_klaim: 9 },
      diagnosis: [{ jenis: 'primer', kode_icd10: 'J18.9' }],
    } as never)

    await expect(
      klaimService.create(actor(USER_ROLES.PETUGAS_CASEMIX), { id_rekam: 1, kode_cbgs: 'I-4-10-I' }),
    ).rejects.toBeInstanceOf(ConflictError)
  })

  it('memakai nominal dari master tarif, bukan input pengguna', async () => {
    vi.mocked(rekamMedisRepository.findById).mockResolvedValue({
      id_rekam: 1,
      klaim: null,
      diagnosis: [{ jenis: 'primer', kode_icd10: 'J18.9' }],
    } as never)
    vi.mocked(masterRepository.findTarif).mockResolvedValue({
      kode_cbgs: 'I-4-10-I',
      deskripsi: 'Pneumonia ringan',
      tarif: 1_500_000,
    } as never)
    tx.klaim.create.mockResolvedValue({
      id_klaim: 11,
      status_klaim: 'draft',
      kode_cbgs: 'I-4-10-I',
      nominal_klaim: 1_500_000,
    })

    const result = await klaimService.create(actor(USER_ROLES.PETUGAS_CASEMIX), {
      id_rekam: 1,
      kode_cbgs: 'I-4-10-I',
    })

    expect(tx.klaim.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        id_rekam: 1,
        kode_cbgs: 'I-4-10-I',
        id_petugas_casemix: 5,
        status_klaim: 'draft',
        nominal_klaim: 1_500_000,
      }),
    })
    expect(result).toEqual({
      id_klaim: 11,
      status_klaim: 'draft',
      kode_cbgs: 'I-4-10-I',
      nominal_klaim: 1_500_000,
    })
  })
})

describe('klaimService.updateStatus', () => {
  it('menolak role selain petugas casemix dan admin', async () => {
    await expect(
      klaimService.updateStatus(actor(USER_ROLES.KEUANGAN), 1, { status_klaim: 'disetujui' }),
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(klaimRepository.findById).not.toHaveBeenCalled()
  })

  it('mengizinkan admin mengubah status klaim', async () => {
    vi.mocked(klaimRepository.findById).mockResolvedValue({ status_klaim: 'draft' } as never)
    tx.klaim.update.mockResolvedValue({
      id_klaim: 1,
      status_klaim: 'disetujui',
      alasan_pending_tolak: null,
      nominal_klaim: 900_000,
    })

    const result = await klaimService.updateStatus(actor(USER_ROLES.ADMIN_TI, 2), 1, {
      status_klaim: 'disetujui',
    })

    expect(result.status_klaim).toBe('disetujui')
    expect(tx.klaim.update).toHaveBeenCalledWith({
      where: { id_klaim: 1 },
      data: { status_klaim: 'disetujui', alasan_pending_tolak: null },
    })
  })

  it('menolak transisi keluar dari status disetujui', async () => {
    vi.mocked(klaimRepository.findById).mockResolvedValue({ status_klaim: 'disetujui' } as never)

    await expect(
      klaimService.updateStatus(actor(USER_ROLES.PETUGAS_CASEMIX), 1, { status_klaim: 'draft' }),
    ).rejects.toBeInstanceOf(ConflictError)
  })

  it('menolak transisi yang tidak ada pada tabel', async () => {
    vi.mocked(klaimRepository.findById).mockResolvedValue({ status_klaim: 'draft' } as never)

    await expect(
      klaimService.updateStatus(actor(USER_ROLES.PETUGAS_CASEMIX), 1, { status_klaim: 'lainnya' as never }),
    ).rejects.toBeInstanceOf(ConflictError)
  })

  it('mewajibkan alasan saat menuju pending', async () => {
    vi.mocked(klaimRepository.findById).mockResolvedValue({ status_klaim: 'draft' } as never)

    await expect(
      klaimService.updateStatus(actor(USER_ROLES.PETUGAS_CASEMIX), 1, { status_klaim: 'pending' }),
    ).rejects.toBeInstanceOf(ValidationError)
    expect(tx.klaim.update).not.toHaveBeenCalled()
  })

  it('menyimpan alasan saat transisi draft ke pending', async () => {
    vi.mocked(klaimRepository.findById).mockResolvedValue({ status_klaim: 'draft' } as never)
    tx.klaim.update.mockResolvedValue({
      id_klaim: 1,
      status_klaim: 'pending',
      alasan_pending_tolak: 'Berkas laboratorium belum lengkap',
      nominal_klaim: 900_000,
    })

    const result = await klaimService.updateStatus(actor(USER_ROLES.PETUGAS_CASEMIX), 1, {
      status_klaim: 'pending',
      alasan_pending_tolak: '  Berkas laboratorium belum lengkap  ',
    })

    expect(tx.klaim.update).toHaveBeenCalledWith({
      where: { id_klaim: 1 },
      data: {
        status_klaim: 'pending',
        alasan_pending_tolak: 'Berkas laboratorium belum lengkap',
      },
    })
    expect(result.status_klaim).toBe('pending')
  })

  it('menghapus alasan lama saat transisi ke disetujui', async () => {
    vi.mocked(klaimRepository.findById).mockResolvedValue({ status_klaim: 'pending' } as never)
    tx.klaim.update.mockResolvedValue({
      id_klaim: 1,
      status_klaim: 'disetujui',
      alasan_pending_tolak: null,
      nominal_klaim: 900_000,
    })

    await klaimService.updateStatus(actor(USER_ROLES.PETUGAS_CASEMIX), 1, {
      status_klaim: 'disetujui',
      alasan_pending_tolak: 'alasan lama',
    })

    expect(tx.klaim.update).toHaveBeenCalledWith({
      where: { id_klaim: 1 },
      data: { status_klaim: 'disetujui', alasan_pending_tolak: null },
    })
  })
})
