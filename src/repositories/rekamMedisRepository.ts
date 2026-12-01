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

const dokterSelect = {
  id_user: true,
  nama: true,
  profesi: true,
} as const

export const rekamMedisRepository = {
  async list(params: {
    pasienId?: number
    status: 'all' | 'aktif' | 'selesai'
    page: number
    limit: number
  }) {
    const where: Prisma.RekamMedisWhereInput = {
      deleted_at: null,
      ...(params.pasienId ? { id_pasien: params.pasienId } : {}),
      ...(params.status === 'aktif'
        ? { tanggal_pulang: null, jenis_perawatan: 'rawat_inap' }
        : params.status === 'selesai'
          ? { tanggal_pulang: { not: null } }
          : {}),
    }

    const [items, total] = await prisma.$transaction([
      prisma.rekamMedis.findMany({
        where,
        include: { pasien: { select: pasienSelect }, dokter: { select: dokterSelect } },
        orderBy: { tanggal_kunjungan: 'desc' },
        skip: (params.page - 1) * params.limit,
        take: params.limit,
      }),
      prisma.rekamMedis.count({ where }),
    ])

    return { items, total }
  },

  findById(id: number) {
    return prisma.rekamMedis.findFirst({
      where: { id_rekam: id, deleted_at: null },
      include: {
        pasien: true,
        dokter: { select: dokterSelect },
        diagnosis: { include: { diagnosis: true }, orderBy: { id: 'asc' } },
        tindakan: {
          include: { tindakan: true },
          orderBy: { id_detail: 'asc' },
        },
        klaim: { include: { tarif: true, petugas: { select: dokterSelect } } },
      },
    })
  },

  findBasicById(id: number) {
    return prisma.rekamMedis.findFirst({ where: { id_rekam: id, deleted_at: null } })
  },

  create(data: Prisma.RekamMedisCreateInput) {
    return prisma.rekamMedis.create({ data })
  },

  update(id: number, data: Prisma.RekamMedisUpdateInput) {
    return prisma.rekamMedis.update({ where: { id_rekam: id }, data })
  },

  softDelete(id: number) {
    return prisma.rekamMedis.update({
      where: { id_rekam: id },
      data: { deleted_at: new Date() },
    })
  },

  countDiagnosis(idRekam: number) {
    return prisma.rekamDiagnosis.count({ where: { id_rekam: idRekam } })
  },

  findDiagnosisById(id: number) {
    return prisma.rekamDiagnosis.findUnique({ where: { id } })
  },

  addDiagnosis(data: Prisma.RekamDiagnosisCreateInput) {
    return prisma.rekamDiagnosis.create({ data, include: { diagnosis: true } })
  },

  removeDiagnosis(id: number) {
    return prisma.rekamDiagnosis.delete({ where: { id } })
  },

  findTindakanById(id: number) {
    return prisma.detailTindakan.findUnique({ where: { id_detail: id } })
  },

  addTindakan(data: Prisma.DetailTindakanCreateInput) {
    return prisma.detailTindakan.create({ data, include: { tindakan: true } })
  },

  updateTindakanJumlah(id: number, jumlah: number) {
    return prisma.detailTindakan.update({
      where: { id_detail: id },
      data: { jumlah },
      include: { tindakan: true },
    })
  },

  removeTindakan(id: number) {
    return prisma.detailTindakan.delete({ where: { id_detail: id } })
  },

  findTindakanByVisitAndCode(idRekam: number, kode: string) {
    return prisma.detailTindakan.findUnique({
      where: { id_rekam_kode_tindakan: { id_rekam: idRekam, kode_tindakan: kode } },
    })
  },

  findDiagnosisByVisitAndCode(idRekam: number, kode: string) {
    return prisma.rekamDiagnosis.findUnique({
      where: { id_rekam_kode_icd10: { id_rekam: idRekam, kode_icd10: kode } },
    })
  },

  findPrimaryDiagnosis(idRekam: number) {
    return prisma.rekamDiagnosis.findFirst({ where: { id_rekam: idRekam, jenis: 'primer' } })
  },

  listVisitorDoctors() {
    return prisma.user.findMany({
      where: { deleted_at: null, role: { nama_role: 'dokter_dpjp' } },
      select: { id_user: true, nama: true, profesi: true },
      orderBy: { nama: 'asc' },
    })
  },
}
