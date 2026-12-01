import { prisma } from '@/lib/prisma'

export interface CbgRuleMatch {
  id: number
  kode_icd10_primer: string
  kode_tindakan: string | null
  kode_cbgs: string
  prioritas: number
  tarif: {
    kode_cbgs: string
    deskripsi: string
    tarif: unknown
  }
}

export const masterRepository = {
  searchIcd10(query: string) {
    const pattern = `%${query}%`
    return prisma.$queryRaw<
      Array<{ kode_icd10: string; nama_diagnosis: string; kategori: string | null }>
    >`
      SELECT kode_icd10, nama_diagnosis, kategori
      FROM diagnosis
      WHERE kode_icd10 ILIKE ${pattern} OR nama_diagnosis ILIKE ${pattern}
      ORDER BY similarity(nama_diagnosis, ${query}) DESC, kode_icd10 ASC
      LIMIT 20
    `
  },

  searchIcd9(query: string) {
    const pattern = `%${query}%`
    return prisma.$queryRaw<
      Array<{ kode_tindakan: string; nama_tindakan: string; tarif_standar: unknown }>
    >`
      SELECT kode_tindakan, nama_tindakan, tarif_standar
      FROM tindakan
      WHERE kode_tindakan ILIKE ${pattern} OR nama_tindakan ILIKE ${pattern}
      ORDER BY similarity(nama_tindakan, ${query}) DESC, kode_tindakan ASC
      LIMIT 20
    `
  },

  listIcd10() {
    return prisma.diagnosis.findMany({ orderBy: { kode_icd10: 'asc' } })
  },

  listIcd9() {
    return prisma.tindakan.findMany({ orderBy: { kode_tindakan: 'asc' } })
  },

  findDiagnosis(kode: string) {
    return prisma.diagnosis.findUnique({ where: { kode_icd10: kode } })
  },

  findTindakan(kode: string) {
    return prisma.tindakan.findUnique({ where: { kode_tindakan: kode } })
  },

  findTarif(kode: string) {
    return prisma.tarifCbg.findUnique({ where: { kode_cbgs: kode } })
  },

  listTarif() {
    return prisma.tarifCbg.findMany({ orderBy: { kode_cbgs: 'asc' } })
  },

  findCbgRules(icd10Primer: string, tindakanCodes: string[]): Promise<CbgRuleMatch[]> {
    return prisma.cbgRule.findMany({
      where: {
        kode_icd10_primer: icd10Primer,
        OR: [
          { kode_tindakan: null },
          ...(tindakanCodes.length ? [{ kode_tindakan: { in: tindakanCodes } }] : []),
        ],
      },
      include: { tarif: true },
      orderBy: [{ prioritas: 'asc' }, { id: 'asc' }],
    }) as Promise<CbgRuleMatch[]>
  },
}
