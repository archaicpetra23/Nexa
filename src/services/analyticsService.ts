import { analyticsRepository } from '@/repositories/analyticsRepository'
import { klaimRepository } from '@/repositories/klaimRepository'

function csvCell(value: unknown) {
  const text = value === null || value === undefined ? '' : String(value)
  return `"${text.replace(/"/g, '""')}"`
}

export const analyticsService = {
  async summary() {
    const [summary, trend, latest] = await Promise.all([
      analyticsRepository.summary(),
      analyticsRepository.monthlyTrend(12),
      analyticsRepository.latestClaims(5),
    ])

    return { ...summary, monthly_trend: trend, latest_claims: latest }
  },

  async topDiseases(limit: number, year?: number) {
    return analyticsRepository.topDiseases(limit, year)
  },

  async exportClaims(params: {
    format: 'csv' | 'json'
    status: string
    tanggalMulai?: string
    tanggalSelesai?: string
  }) {
    const rows = await klaimRepository.findByStatus(params.status)

    const filtered = rows.filter((row) => {
      const date = new Date(row.tanggal_klaim).getTime()
      if (params.tanggalMulai && date < new Date(`${params.tanggalMulai}T00:00:00.000Z`).getTime()) {
        return false
      }
      if (params.tanggalSelesai && date > new Date(`${params.tanggalSelesai}T23:59:59.999Z`).getTime()) {
        return false
      }
      return true
    })

    const mapped = filtered.map((row, index) => ({
      no: index + 1,
      id_klaim: row.id_klaim,
      tanggal_klaim: row.tanggal_klaim.toISOString().slice(0, 10),
      id_rekam: row.id_rekam,
      nama_pasien: row.rekam.pasien.nama,
      nik: row.rekam.pasien.nik,
      dokter: row.rekam.dokter.nama,
      kode_cbgs: row.kode_cbgs,
      deskripsi_cbgs: row.tarif.deskripsi,
      status_klaim: row.status_klaim,
      nominal_klaim: Number(row.nominal_klaim),
      alasan_pending_tolak: row.alasan_pending_tolak ?? '',
    }))

    if (params.format === 'json') {
      return {
        contentType: 'application/json',
        filename: 'klaim-nexa.json',
        body: JSON.stringify({ items: mapped, total: mapped.length }),
      }
    }

    const header = [
      'no',
      'id_klaim',
      'tanggal_klaim',
      'id_rekam',
      'nama_pasien',
      'nik',
      'dokter',
      'kode_cbgs',
      'deskripsi_cbgs',
      'status_klaim',
      'nominal_klaim',
      'alasan_pending_tolak',
    ]

    const lines = [header.join(',')]
    for (const row of mapped) {
      lines.push(header.map((key) => csvCell((row as Record<string, unknown>)[key])).join(','))
    }

    return {
      contentType: 'text/csv; charset=utf-8',
      filename: 'klaim-nexa.csv',
      body: `\uFEFF${lines.join('\n')}`,
    }
  },
}
