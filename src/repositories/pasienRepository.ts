import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'

export interface PasienListParams {
  search: string
  page: number
  limit: number
}

function activePatientWhere(): Prisma.PasienWhereInput {
  return { deleted_at: null }
}

export const pasienRepository = {
  async list({ search, page, limit }: PasienListParams) {
    const where: Prisma.PasienWhereInput = {
      ...activePatientWhere(),
      ...(search
        ? {
            OR: [
              { nama: { contains: search, mode: 'insensitive' } },
              { nik: { contains: search } },
              { no_bpjs: { contains: search } },
            ],
          }
        : {}),
    }

    const [items, total] = await prisma.$transaction([
      prisma.pasien.findMany({
        where,
        orderBy: { updated_at: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.pasien.count({ where }),
    ])

    return { items, total }
  },

  findById(id: number) {
    return prisma.pasien.findFirst({ where: { id_pasien: id, deleted_at: null } })
  },

  findByIdIncludingDeleted(id: number) {
    return prisma.pasien.findUnique({ where: { id_pasien: id } })
  },

  findByNik(nik: string) {
    return prisma.pasien.findFirst({ where: { nik, deleted_at: null } })
  },

  findByNoBpjs(noBpjs: string) {
    return prisma.pasien.findFirst({ where: { no_bpjs: noBpjs, deleted_at: null } })
  },

  create(data: Prisma.PasienCreateInput) {
    return prisma.pasien.create({ data })
  },

  update(id: number, data: Prisma.PasienUpdateInput) {
    return prisma.pasien.update({ where: { id_pasien: id }, data })
  },

  softDelete(id: number) {
    return prisma.pasien.update({
      where: { id_pasien: id },
      data: { deleted_at: new Date() },
    })
  },

  countActiveVisits(id: number) {
    return prisma.rekamMedis.count({ where: { id_pasien: id, deleted_at: null } })
  },
}
