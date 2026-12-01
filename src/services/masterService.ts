import { ValidationError } from '@/lib/errors'
import { masterRepository } from '@/repositories/masterRepository'

export const masterService = {
  async searchIcd10(query: string) {
    const trimmed = query.trim()
    if (trimmed.length < 2) return []
    return masterRepository.searchIcd10(trimmed)
  },

  async searchIcd9(query: string) {
    const trimmed = query.trim()
    if (trimmed.length < 2) return []
    const rows = await masterRepository.searchIcd9(trimmed)
    return rows.map((row) => ({ ...row, tarif_standar: Number(row.tarif_standar) }))
  },

  async recommendation(icd10Primer: string, tindakanCodes: string[]) {
    const diagnosis = await masterRepository.findDiagnosis(icd10Primer)
    if (!diagnosis) throw new ValidationError(`Kode ICD-10 ${icd10Primer} tidak ditemukan`)

    const validCodes: string[] = []
    for (const code of tindakanCodes) {
      const tindakan = await masterRepository.findTindakan(code)
      if (tindakan) validCodes.push(code)
    }

    const rules = await masterRepository.findCbgRules(icd10Primer, validCodes)
    const ranked = [...rules].sort((a, b) => {
      const aMatch = a.kode_tindakan ? 0 : 1
      const bMatch = b.kode_tindakan ? 0 : 1
      if (aMatch !== bMatch) return aMatch - bMatch
      return a.prioritas - b.prioritas
    })

    return {
      diagnosis: { kode_icd10: diagnosis.kode_icd10, nama_diagnosis: diagnosis.nama_diagnosis },
      recommended: ranked[0]
        ? {
            kode_cbgs: ranked[0].kode_cbgs,
            deskripsi: ranked[0].tarif.deskripsi,
            tarif: Number(ranked[0].tarif.tarif),
            matched_tindakan: ranked[0].kode_tindakan,
            prioritas: ranked[0].prioritas,
          }
        : null,
      alternatives: ranked.slice(1).map((rule) => ({
        kode_cbgs: rule.kode_cbgs,
        deskripsi: rule.tarif.deskripsi,
        tarif: Number(rule.tarif.tarif),
        matched_tindakan: rule.kode_tindakan,
        prioritas: rule.prioritas,
      })),
    }
  },

  async tarifList() {
    const rows = await masterRepository.listTarif()
    return rows.map((row) => ({
      kode_cbgs: row.kode_cbgs,
      deskripsi: row.deskripsi,
      tarif: Number(row.tarif),
    }))
  },
}
