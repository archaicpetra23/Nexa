import { recordAuditLog } from '@/lib/audit'
import { ConflictError, ForbiddenError, NotFoundError } from '@/lib/errors'
import { toPaginated } from '@/lib/pagination'
import { prisma } from '@/lib/prisma'
import { pasienRepository } from '@/repositories/pasienRepository'
import type { PasienInput, PasienSearchInput } from '@/validators/pasien'
import type { AuthUser } from '@/types/auth'
import { USER_ROLES } from '@/types'

function serializePasien(pasien: {
  id_pasien: number
  nik: string
  no_bpjs: string | null
  nama: string
  tanggal_lahir: Date
  jenis_kelamin: string
  alamat: string
  no_hp: string | null
  created_at: Date
  updated_at: Date
}) {
  return {
    id_pasien: pasien.id_pasien,
    nik: pasien.nik,
    no_bpjs: pasien.no_bpjs,
    nama: pasien.nama,
    tanggal_lahir: pasien.tanggal_lahir.toISOString().slice(0, 10),
    jenis_kelamin: pasien.jenis_kelamin,
    alamat: pasien.alamat,
    no_hp: pasien.no_hp,
    created_at: pasien.created_at.toISOString(),
    updated_at: pasien.updated_at.toISOString(),
  }
}

async function assertUniqueAttributes(input: PasienInput, excludeId?: number) {
  const existingNik = await pasienRepository.findByNik(input.nik)
  if (existingNik && existingNik.id_pasien !== excludeId) {
    throw new ConflictError(`NIK ${input.nik} sudah terdaftar atas nama ${existingNik.nama}`)
  }

  if (input.no_bpjs) {
    const existingBpjs = await pasienRepository.findByNoBpjs(input.no_bpjs)
    if (existingBpjs && existingBpjs.id_pasien !== excludeId) {
      throw new ConflictError(`Nomor BPJS ${input.no_bpjs} sudah terdaftar atas nama ${existingBpjs.nama}`)
    }
  }
}

export const pasienService = {
  async list(params: PasienSearchInput) {
    const { items, total } = await pasienRepository.list(params)
    return toPaginated(items.map(serializePasien), total, params.page, params.limit)
  },

  async detail(id: number) {
    const pasien = await pasienRepository.findById(id)
    if (!pasien) throw new NotFoundError('Pasien tidak ditemukan')
    return serializePasien(pasien)
  },

  async create(actor: AuthUser, input: PasienInput) {
    if (actor.role !== USER_ROLES.PETUGAS_RM && actor.role !== USER_ROLES.ADMIN_TI) {
      throw new ForbiddenError('Hanya petugas rekam medis atau admin yang dapat mendaftarkan pasien')
    }

    await assertUniqueAttributes(input)

    const pasien = await prisma.$transaction(async (tx) => {
      const created = await tx.pasien.create({
        data: {
          nik: input.nik,
          no_bpjs: input.no_bpjs || null,
          nama: input.nama,
          tanggal_lahir: new Date(`${input.tanggal_lahir}T00:00:00.000Z`),
          jenis_kelamin: input.jenis_kelamin,
          alamat: input.alamat,
          no_hp: input.no_hp || null,
        },
      })

      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'pasien',
        action: 'INSERT',
        recordId: created.id_pasien,
      })

      return created
    })

    return serializePasien(pasien)
  },

  async update(actor: AuthUser, id: number, input: PasienInput) {
    if (actor.role !== USER_ROLES.PETUGAS_RM && actor.role !== USER_ROLES.ADMIN_TI) {
      throw new ForbiddenError('Hanya petugas rekam medis atau admin yang dapat memperbarui data pasien')
    }

    const existing = await pasienRepository.findById(id)
    if (!existing) throw new NotFoundError('Pasien tidak ditemukan')

    await assertUniqueAttributes(input, id)

    const pasien = await prisma.$transaction(async (tx) => {
      const updated = await tx.pasien.update({
        where: { id_pasien: id },
        data: {
          nik: input.nik,
          no_bpjs: input.no_bpjs || null,
          nama: input.nama,
          tanggal_lahir: new Date(`${input.tanggal_lahir}T00:00:00.000Z`),
          jenis_kelamin: input.jenis_kelamin,
          alamat: input.alamat,
          no_hp: input.no_hp || null,
        },
      })

      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'pasien',
        action: 'UPDATE',
        recordId: id,
      })

      return updated
    })

    return serializePasien(pasien)
  },

  async softDelete(actor: AuthUser, id: number) {
    if (actor.role !== USER_ROLES.PETUGAS_RM && actor.role !== USER_ROLES.ADMIN_TI) {
      throw new ForbiddenError('Anda tidak memiliki izin menghapus data pasien')
    }

    const existing = await pasienRepository.findById(id)
    if (!existing) throw new NotFoundError('Pasien tidak ditemukan')

    await prisma.$transaction(async (tx) => {
      await tx.pasien.update({ where: { id_pasien: id }, data: { deleted_at: new Date() } })
      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'pasien',
        action: 'DELETE',
        recordId: id,
      })
    })

    return { id_pasien: id }
  },
}
