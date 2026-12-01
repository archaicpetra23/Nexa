import { prisma } from '@/lib/prisma'

export const analyticsRepository = {
  async summary() {
    const [totalPasien, grouped, approvedSum, activeVisits] = await Promise.all([
      prisma.pasien.count({ where: { deleted_at: null } }),
      prisma.klaim.groupBy({
        by: ['status_klaim'],
        where: { deleted_at: null },
        _count: { _all: true },
      }),
      prisma.klaim.aggregate({
        where: { deleted_at: null, status_klaim: 'disetujui' },
        _sum: { nominal_klaim: true },
      }),
      prisma.rekamMedis.count({
        where: { deleted_at: null, jenis_perawatan: 'rawat_inap', tanggal_pulang: null },
      }),
    ])

    const counts = new Map(grouped.map((row) => [row.status_klaim, row._count._all]))
    const result = {
      total_pasien: totalPasien,
      total_klaim: 0,
      klaim_draft: counts.get('draft') ?? 0,
      klaim_pending: counts.get('pending') ?? 0,
      klaim_disetujui: counts.get('disetujui') ?? 0,
      klaim_ditolak: counts.get('ditolak') ?? 0,
      total_nominal_disetujui: Number(approvedSum._sum.nominal_klaim ?? 0),
      kunjungan_aktif: activeVisits,
    }

    result.total_klaim =
      result.klaim_draft +
      result.klaim_pending +
      result.klaim_disetujui +
      result.klaim_ditolak

    return result
  },

  async topDiseases(limit: number, year?: number) {
    const where = {
      jenis: 'primer',
      rekam: {
        deleted_at: null,
        ...(year
          ? {
              tanggal_kunjungan: {
                gte: new Date(`${year}-01-01T00:00:00.000Z`),
                lte: new Date(`${year}-12-31T23:59:59.999Z`),
              },
            }
          : {}),
      },
    }

    const grouped = await prisma.rekamDiagnosis.groupBy({
      by: ['kode_icd10'],
      where,
      _count: { _all: true },
      orderBy: { _count: { kode_icd10: 'desc' } },
      take: limit,
    })

    const codes = grouped.map((row) => row.kode_icd10)
    const diagnoses = await prisma.diagnosis.findMany({
      where: { kode_icd10: { in: codes } },
    })
    const nameByCode = new Map(diagnoses.map((row) => [row.kode_icd10, row.nama_diagnosis]))

    return grouped.map((row) => ({
      kode_icd10: row.kode_icd10,
      nama_diagnosis: nameByCode.get(row.kode_icd10) ?? row.kode_icd10,
      total: row._count._all,
    }))
  },

  async monthlyTrend(months = 12) {
    const now = new Date()
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1))

    const claims = await prisma.klaim.findMany({
      where: { deleted_at: null, tanggal_klaim: { gte: start } },
      select: { tanggal_klaim: true, status_klaim: true, nominal_klaim: true },
    })

    const buckets = new Map<string, { submitted: number; approved: number; count: number }>()
    for (let index = 0; index < months; index += 1) {
      const date = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + index, 1))
      const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
      buckets.set(key, { submitted: 0, approved: 0, count: 0 })
    }

    for (const claim of claims) {
      const date = new Date(claim.tanggal_klaim)
      const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
      const bucket = buckets.get(key)
      if (!bucket) continue
      bucket.submitted += Number(claim.nominal_klaim)
      bucket.count += 1
      if (claim.status_klaim === 'disetujui') {
        bucket.approved += Number(claim.nominal_klaim)
      }
    }

    return Array.from(buckets.entries()).map(([month, value]) => ({ month, ...value }))
  },

  async latestClaims(limit: number) {
    return prisma.klaim.findMany({
      where: { deleted_at: null },
      include: {
        tarif: true,
        rekam: {
          include: {
            pasien: {
              select: { id_pasien: true, nama: true, nik: true },
            },
          },
        },
      },
      orderBy: { updated_at: 'desc' },
      take: limit,
    })
  },
}
