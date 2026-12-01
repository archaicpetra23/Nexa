import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'

const pasienSelect = {
  id_pasien: true,
  nama: true,
  nik: true,
  no_bpjs: true,
  jenis_kelamin: true,
  tanggal_lahir: true,
} as const

export interface KlaimListParams {
  status: string
  tanggalMulai?: string
  tanggalSelesai?: string
  page: number
  limit: number
}

function buildWhere(params: Omit<KlaimListParams, 'page' | 'limit'>): Prisma.KlaimWhereInput {
  const where: Prisma.KlaimWhereInput = { deleted_at: null }

  if (params.status && params.status !== 'all') {
    where.status_klaim = params.status
  }

  if (params.tanggalMulai || params.tanggalSelesai) {
    where.tanggal_klaim = {
      ...(params.tanggalMulai ? { gte: new Date(`${params.tanggalMulai}T00:00:00.000Z`) } : {}),
      ...(params.tanggalSelesai ? { lte: new Date(`${params.tanggalSelesai}T23:59:59.999Z`) } : {}),
    }
  }

  return where
}

export const klaimRepository = {
  async list(params: KlaimListParams) {
    const where = buildWhere(params)
    const [items, total] = await prisma.$transaction([
      prisma.klaim.findMany({
        where,
        include: {
          tarif: true,
          rekam: { include: { pasien: { select: pasienSelect } } },
          petugas: { select: { id_user: true, nama: true } },
        },
        orderBy: { tanggal_klaim: 'desc' },
        skip: (params.page - 1) * params.limit,
        take: params.limit,
      }),
      prisma.klaim.count({ where }),
    ])

    return { items, total }
  },

  findById(id: number) {
    return prisma.klaim.findFirst({
      where: { id_klaim: id, deleted_at: null },
      include: {
        tarif: true,
        petugas: { select: { id_user: true, nama: true } },
        rekam: {
          include: {
            pasien: true,
            dokter: { select: { id_user: true, nama: true, profesi: true } },
            diagnosis: { include: { diagnosis: true } },
            tindakan: { include: { tindakan: true } },
          },
        },
      },
    })
  },

  findByRekamId(idRekam: number) {
    return prisma.klaim.findFirst({ where: { id_rekam: idRekam, deleted_at: null } })
  },

  create(data: Prisma.KlaimCreateInput) {
    return prisma.klaim.create({ data })
  },

  updateStatus(id: number, data: Prisma.KlaimUpdateInput) {
    return prisma.klaim.update({ where: { id_klaim: id }, data })
  },

  findByStatus(status: string) {
    return prisma.klaim.findMany({
      where: { deleted_at: null, ...(status !== 'all' ? { status_klaim: status } : {}) },
      include: {
        tarif: true,
        rekam: { include: { pasien: { select: pasienSelect }, dokter: { select: { nama: true } } } },
      },
      orderBy: { tanggal_klaim: 'desc' },
    })
  },
}
