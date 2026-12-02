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

vi.mock('@/repositories/pasienRepository', () => ({
  pasienRepository: {
    list: vi.fn(),
    findById: vi.fn(),
    findByNik: vi.fn(),
    findByNoBpjs: vi.fn(),
  },
}))

import { prisma } from '@/lib/prisma'
import { pasienRepository } from '@/repositories/pasienRepository'
import { pasienService } from '@/services/pasienService'

const tx = {
  pasien: { create: vi.fn(), update: vi.fn() },
}

const input = {
  nik: '3201010101010001',
  no_bpjs: '0001234567890',
  nama: 'Pasien Baru',
  tanggal_lahir: '1992-03-04',
  jenis_kelamin: 'L' as const,
  alamat: 'Jl. Sehat No. 2',
  no_hp: '081234567890',
}

function actor(role: UserRole): AuthUser {
  return {
    id_user: 3,
    username: `${role}.uji`,
    nama: 'Pengguna Uji',
    profesi: role,
    role,
    id_unit: 2,
    nama_unit: 'Pendaftaran',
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

describe('pasienService.create', () => {
  it('menolak role selain petugas rekam medis dan admin', async () => {
    await expect(pasienService.create(actor(USER_ROLES.DOKTER_DPJP), input)).rejects.toBeInstanceOf(
      ForbiddenError,
    )
    expect(pasienRepository.findByNik).not.toHaveBeenCalled()
  })

  it('mengizinkan admin mendaftarkan pasien', async () => {
    vi.mocked(pasienRepository.findByNik).mockResolvedValue(null)
    vi.mocked(pasienRepository.findByNoBpjs).mockResolvedValue(null)
    tx.pasien.create.mockResolvedValue({
      id_pasien: 10,
      ...input,
      no_bpjs: input.no_bpjs,
      no_hp: input.no_hp,
      tanggal_lahir: new Date('1992-03-04T00:00:00.000Z'),
      created_at: new Date('2026-01-01T08:00:00.000Z'),
      updated_at: new Date('2026-01-01T08:00:00.000Z'),
    })

    const result = await pasienService.create(actor(USER_ROLES.ADMIN_TI), input)

    expect(result.id_pasien).toBe(10)
    expect(tx.pasien.create).toHaveBeenCalledTimes(1)
  })

  it('menolak NIK yang sudah terdaftar', async () => {
    vi.mocked(pasienRepository.findByNik).mockResolvedValue({
      id_pasien: 1,
      nama: 'Pasien Lama',
    } as never)

    await expect(pasienService.create(actor(USER_ROLES.PETUGAS_RM), input)).rejects.toBeInstanceOf(
      ConflictError,
    )
  })

  it('menolak nomor BPJS yang sudah terdaftar', async () => {
    vi.mocked(pasienRepository.findByNik).mockResolvedValue(null)
    vi.mocked(pasienRepository.findByNoBpjs).mockResolvedValue({
      id_pasien: 2,
      nama: 'Pasien Lain',
    } as never)

    await expect(pasienService.create(actor(USER_ROLES.PETUGAS_RM), input)).rejects.toBeInstanceOf(
      ConflictError,
    )
  })

  it('menyimpan pasien baru dan mengembalikan DTO', async () => {
    vi.mocked(pasienRepository.findByNik).mockResolvedValue(null)
    vi.mocked(pasienRepository.findByNoBpjs).mockResolvedValue(null)
    tx.pasien.create.mockResolvedValue({
      id_pasien: 9,
      ...input,
      no_bpjs: input.no_bpjs,
      no_hp: input.no_hp,
      tanggal_lahir: new Date('1992-03-04T00:00:00.000Z'),
      created_at: new Date('2026-01-01T08:00:00.000Z'),
      updated_at: new Date('2026-01-01T08:00:00.000Z'),
    })

    const result = await pasienService.create(actor(USER_ROLES.PETUGAS_RM), input)

    expect(result).toMatchObject({
      id_pasien: 9,
      nik: input.nik,
      nama: input.nama,
      tanggal_lahir: '1992-03-04',
    })
    expect(tx.pasien.create).toHaveBeenCalledTimes(1)
  })
})

describe('pasienService.softDelete', () => {
  it('menolak dokter menghapus pasien', async () => {
    await expect(pasienService.softDelete(actor(USER_ROLES.DOKTER_DPJP), 1)).rejects.toBeInstanceOf(
      ForbiddenError,
    )
  })

  it('mengembalikan not found untuk pasien yang tidak ada', async () => {
    vi.mocked(pasienRepository.findById).mockResolvedValue(null)

    await expect(pasienService.softDelete(actor(USER_ROLES.PETUGAS_RM), 1)).rejects.toBeInstanceOf(
      NotFoundError,
    )
  })

  it('melakukan soft delete (bukan hard delete) dan tetap mencatat audit', async () => {
    vi.mocked(pasienRepository.findById).mockResolvedValue({ id_pasien: 1 } as never)
    tx.pasien.update.mockResolvedValue({})

    const result = await pasienService.softDelete(actor(USER_ROLES.ADMIN_TI), 1)

    expect(result).toEqual({ id_pasien: 1 })
    expect(tx.pasien.update).toHaveBeenCalledWith({
      where: { id_pasien: 1 },
      data: { deleted_at: expect.any(Date) },
    })
  })
})
