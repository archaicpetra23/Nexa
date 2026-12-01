import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Download, TrendingUp, Wallet, ClipboardCheck, ArrowRight } from 'lucide-react'
import { PageHeader, Panel, PanelHead, StatusBadge } from '@/components/layout/PageChrome'
import { getCurrentUser } from '@/lib/auth'
import { analyticsService } from '@/services/analyticsService'
import { klaimService } from '@/services/klaimService'
import { claimCode, formatCurrency, formatDate } from '@/lib/format'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Keuangan' }

export default async function KeuanganPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const [summary, approved, pending] = await Promise.all([
    analyticsService.summary(),
    klaimService.list({ status: 'disetujui', page: 1, limit: 10 }),
    klaimService.list({ status: 'pending', page: 1, limit: 5 }),
  ])

  const average =
    summary.klaim_disetujui > 0 ? summary.total_nominal_disetujui / summary.klaim_disetujui : 0

  return (
    <>
      <PageHeader
        title="Keuangan & Verifikasi"
        description="Rekapitulasi klaim disetujui dan pemantauan klaim yang menunggu verifikasi."
        icon={Wallet}
        eyebrow="Casemix & Klaim"
        actions={
          <a
            href="/api/v1/analytics/export-klaim?format=csv&status=disetujui"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-[13px] font-medium text-white hover:bg-primary-hover"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Unduh Rekap CSV
          </a>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <FinanceCard
          icon={Wallet}
          label="Total Klaim Disetujui"
          value={formatCurrency(summary.total_nominal_disetujui)}
          detail={`${summary.klaim_disetujui} berkas klaim`}
        />
        <FinanceCard
          icon={TrendingUp}
          label="Rata-rata per Klaim"
          value={formatCurrency(average)}
          detail="Nominal disetujui / berkas"
        />
        <FinanceCard
          icon={ClipboardCheck}
          label="Menunggu Verifikasi"
          value={String(summary.klaim_pending)}
          detail="Berkas berstatus pending"
        />
        <FinanceCard
          icon={Wallet}
          label="Klaim Ditolak"
          value={String(summary.klaim_ditolak)}
          detail="Perlu perbaikan casemix"
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Panel>
          <PanelHead
            title="Klaim Disetujui Terbaru"
            description="Berkas siap ditagihkan ke BPJS Kesehatan"
            action={
              <Link href="/klaim?status=disetujui" className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary">
                Semua klaim <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          <div className="overflow-x-auto border-t border-[#E5E2DB]">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#FAF9F7] text-[11px] uppercase tracking-wide text-[#6B7280]">
                  <th scope="col" className="px-5 py-3 font-medium">No. Klaim</th>
                  <th scope="col" className="px-5 py-3 font-medium">Pasien</th>
                  <th scope="col" className="px-5 py-3 font-medium">INA-CBGs</th>
                  <th scope="col" className="px-5 py-3 font-medium">Tanggal</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">Nominal</th>
                </tr>
              </thead>
              <tbody>
                {approved.items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-[#6B7280]">
                      Belum ada klaim disetujui.
                    </td>
                  </tr>
                ) : (
                  approved.items.map((row) => (
                    <tr key={row.id_klaim} className="border-t border-[#E5E2DB] hover:bg-[#FCFBF9]">
                      <td className="whitespace-nowrap px-5 py-3">
                        <Link
                          href={`/klaim/${row.id_klaim}`}
                          className="font-mono text-xs font-semibold text-primary hover:underline"
                        >
                          {claimCode(row.id_klaim)}
                        </Link>
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-medium text-[#1F2937]">{row.rekam_medis.pasien.nama}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                          {row.rekam_medis.pasien.nik}
                        </p>
                      </td>
                      <td className="px-5 py-3">
                        <span className="rounded bg-[#EFEFEC] px-2 py-1 font-mono text-xs font-semibold">
                          {row.kode_cbgs}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                        {formatDate(row.tanggal_klaim)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-slate-700">
                        {formatCurrency(row.nominal_klaim)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {approved.items.length > 0 ? (
                <tfoot>
                  <tr className="border-t border-[#E5E2DB] bg-[#FAF9F7]">
                    <td colSpan={4} className="px-5 py-3 text-right text-[13px] font-medium text-[#6B7280]">
                      Total halaman ini
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right text-sm font-semibold text-primary">
                      {formatCurrency(approved.items.reduce((sum, row) => sum + row.nominal_klaim, 0))}
                    </td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
        </Panel>

        <Panel>
          <PanelHead title="Perlu Verifikasi" description="Klaim pending menunggu keputusan" />
          <ul className="divide-y divide-[#E5E2DB] border-t border-[#E5E2DB]">
            {pending.items.length === 0 ? (
              <li className="px-5 py-10 text-center text-[13px] text-[#6B7280]">
                Tidak ada klaim pending.
              </li>
            ) : (
              pending.items.map((row) => (
                <li key={row.id_klaim} className="px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/klaim/${row.id_klaim}`}
                        className="font-mono text-xs font-semibold text-primary hover:underline"
                      >
                        {claimCode(row.id_klaim)}
                      </Link>
                      <p className="mt-0.5 truncate text-[13px] font-medium text-[#1F2937]">
                        {row.rekam_medis.pasien.nama}
                      </p>
                      {row.alasan_pending_tolak ? (
                        <p className="mt-0.5 truncate text-[11px] text-[#B7791F]" title={row.alasan_pending_tolak}>
                          {row.alasan_pending_tolak}
                        </p>
                      ) : null}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[13px] font-semibold text-slate-700">
                        {formatCurrency(row.nominal_klaim)}
                      </p>
                      <StatusBadge status={row.status_klaim} />
                    </div>
                  </div>
                </li>
              ))
            )}
          </ul>
        </Panel>
      </div>
    </>
  )
}

function FinanceCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof Wallet
  label: string
  value: string
  detail: string
}) {
  return (
    <article className="rounded-md border border-[#E5E2DB] bg-white p-5 shadow-card">
      <div className="grid h-[38px] w-[38px] place-items-center rounded-md bg-[#EDF1F4] text-primary">
        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
      </div>
      <p className="mt-4 text-xs font-medium text-[#6B7280]">{label}</p>
      <p className="mt-1 truncate text-[22px] font-semibold tracking-[-0.02em] text-slate-900">{value}</p>
      <p className="mt-1 text-[11px] text-slate-400">{detail}</p>
    </article>
  )
}
