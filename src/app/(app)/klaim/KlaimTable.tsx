'use client'

import Link from 'next/link'
import { CreditCard, Download, Filter, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Panel, PanelHead, StatusBadge } from '@/components/layout/PageChrome'
import { Pagination } from '@/components/layout/Pagination'
import { claimCode, formatCurrency, formatDate } from '@/lib/format'

interface ClaimRow {
  id_klaim: number
  kode_cbgs: string
  deskripsi_cbgs: string | null
  status_klaim: string
  tanggal_klaim: string
  nominal_klaim: number
  alasan_pending_tolak: string | null
  petugas: string | null
  rekam_medis: {
    id_rekam: number
    tanggal_kunjungan: string
    jenis_perawatan: string
    pasien: { id_pasien: number; nama: string; nik: string; no_bpjs?: string | null }
  }
}

export function KlaimTable({
  items,
  total,
  page,
  limit,
  status,
  tanggalMulai,
  tanggalSelesai,
  canExport,
  canUpdateStatus,
}: {
  items: ClaimRow[]
  total: number
  page: number
  limit: number
  status: string
  tanggalMulai: string
  tanggalSelesai: string
  canExport: boolean
  canUpdateStatus: boolean
}) {
  return (
    <>
      <form
        method="get"
        className="mb-4 flex flex-col gap-2 lg:flex-row lg:items-end"
      >
        <div className="lg:w-[180px]">
          <label htmlFor="status" className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-[#6B7280]">
            Status
          </label>
          <Select id="status" name="status" defaultValue={status}>
            <option value="all">Semua status</option>
            <option value="draft">Draft</option>
            <option value="pending">Pending</option>
            <option value="disetujui">Disetujui</option>
            <option value="ditolak">Ditolak</option>
          </Select>
        </div>
        <div className="lg:w-[170px]">
          <label htmlFor="tanggal_mulai" className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-[#6B7280]">
            Dari tanggal
          </label>
          <Input id="tanggal_mulai" type="date" name="tanggal_mulai" defaultValue={tanggalMulai} />
        </div>
        <div className="lg:w-[170px]">
          <label htmlFor="tanggal_selesai" className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-[#6B7280]">
            Sampai tanggal
          </label>
          <Input id="tanggal_selesai" type="date" name="tanggal_selesai" defaultValue={tanggalSelesai} />
        </div>
        <Button type="submit" variant="outline">
          <Filter className="h-4 w-4" aria-hidden="true" />
          Terapkan
        </Button>
        {canExport ? (
          <Button
            type="button"
            variant="outline"
            className="lg:ml-auto"
            onClick={() => {
              const query = new URLSearchParams({ format: 'csv', status })
              if (tanggalMulai) query.set('tanggal_mulai', tanggalMulai)
              if (tanggalSelesai) query.set('tanggal_selesai', tanggalSelesai)
              window.location.href = `/api/v1/analytics/export-klaim?${query.toString()}`
            }}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Unduh CSV
          </Button>
        ) : null}
      </form>

      <Panel>
        <PanelHead
          title="Berkas Klaim INA-CBGs"
          description="Pantau status pengajuan dan verifikasi klaim BPJS."
          action={
            <span className="rounded-full bg-[#EDF1F4] px-3 py-1 text-xs font-semibold text-primary">
              {total} klaim
            </span>
          }
        />
        <div className="overflow-x-auto border-t border-[#E5E2DB]">
          <table className="w-full min-w-[920px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[#FAF9F7] text-[11px] uppercase tracking-wide text-[#6B7280]">
                <th scope="col" className="px-5 py-3 font-medium">No. Klaim</th>
                <th scope="col" className="px-5 py-3 font-medium">Pasien</th>
                <th scope="col" className="px-5 py-3 font-medium">INA-CBGs</th>
                <th scope="col" className="px-5 py-3 font-medium">Tanggal</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">Nominal</th>
                <th scope="col" className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-[#6B7280]">
                    <CreditCard className="mx-auto mb-2 h-6 w-6 text-slate-300" aria-hidden="true" />
                    Belum ada berkas klaim pada filter ini.
                  </td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr key={row.id_klaim} className="border-t border-[#E5E2DB] hover:bg-[#FCFBF9]">
                    <td className="whitespace-nowrap px-5 py-3">
                      <Link
                        href={`/klaim/${row.id_klaim}`}
                        className="font-mono text-xs font-semibold text-primary hover:underline"
                      >
                        {claimCode(row.id_klaim)}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {row.rekam_medis.jenis_perawatan === 'rawat_inap' ? 'Rawat Inap' : 'Rawat Jalan'}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-[#1F2937]">{row.rekam_medis.pasien.nama}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                        {row.rekam_medis.pasien.nik}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <span className="rounded bg-[#EFEFEC] px-2 py-1 font-mono text-xs font-semibold text-[#1F2937]">
                        {row.kode_cbgs}
                      </span>
                      <p className="mt-1 max-w-[190px] truncate text-[11px] text-slate-400">
                        {row.deskripsi_cbgs ?? '-'}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {formatDate(row.tanggal_klaim)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-slate-700">
                      {formatCurrency(row.nominal_klaim)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-start gap-2">
                        <div className="min-w-0">
                          <StatusBadge status={row.status_klaim} />
                          {row.alasan_pending_tolak ? (
                            <p className="mt-1 max-w-[180px] truncate text-[11px] text-slate-400" title={row.alasan_pending_tolak}>
                              {row.alasan_pending_tolak}
                            </p>
                          ) : null}
                        </div>
                        {canUpdateStatus ? (
                          row.status_klaim === 'disetujui' ? (
                            <span
                              className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-slate-300"
                              aria-label="Status klaim sudah final"
                              title="Status disetujui bersifat final"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </span>
                          ) : (
                            <Link
                              href={`/klaim/${row.id_klaim}#status-klaim`}
                              className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-slate-500 hover:bg-[#EDF1F4] hover:text-primary"
                              aria-label={`Edit status klaim ${claimCode(row.id_klaim)}`}
                              title="Edit status klaim"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </Link>
                          )
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page}
          limit={limit}
          total={total}
          basePath="/klaim"
          params={{ status, tanggal_mulai: tanggalMulai, tanggal_selesai: tanggalSelesai }}
        />
      </Panel>
    </>
  )
}
