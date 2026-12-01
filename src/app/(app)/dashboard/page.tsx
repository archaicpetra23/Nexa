import Link from 'next/link'
import {
  ArrowRight,
  BriefcaseMedical,
  FileText,
  Users,
  Wallet,
} from 'lucide-react'
import { PageHeader, Panel, PanelHead, StatusBadge } from '@/components/layout/PageChrome'
import { ClaimTrendChart, TopDiseasesChart } from '@/components/dashboard/DashboardCharts'
import { analyticsService } from '@/services/analyticsService'
import { formatCurrency, formatDate, claimCode } from '@/lib/format'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Dashboard' }

const STATUS_ROWS = [
  { key: 'klaim_disetujui', label: 'Disetujui', color: '#2F7A4F' },
  { key: 'klaim_pending', label: 'Pending', color: '#B7791F' },
  { key: 'klaim_draft', label: 'Draft', color: '#9CA3AF' },
  { key: 'klaim_ditolak', label: 'Ditolak', color: '#B54245' },
] as const

export default async function DashboardPage() {
  const [user, summary, topDiseases] = await Promise.all([
    getCurrentUser(),
    analyticsService.summary(),
    analyticsService.topDiseases(5, new Date().getFullYear()),
  ])

  const total = summary.total_klaim || 1
  const donutStops: string[] = []
  let cursor = 0
  for (const row of STATUS_ROWS) {
    const value = summary[row.key]
    const end = cursor + (value / total) * 100
    donutStops.push(`${row.color} ${cursor}% ${end}%`)
    cursor = end
  }
  if (cursor < 100) donutStops.push(`#EFEFEC ${cursor}% 100%`)

  const cards = [
    {
      icon: Users,
      label: 'Total Pasien',
      value: String(summary.total_pasien),
      detail: `${summary.kunjungan_aktif} kunjungan aktif`,
      hint: 'Data aktif',
    },
    {
      icon: FileText,
      label: 'Total Klaim',
      value: String(summary.total_klaim),
      detail: `${summary.klaim_draft} draft`,
      hint: 'Perlu dilengkapi',
    },
    {
      icon: BriefcaseMedical,
      label: 'Klaim Perlu Tindakan',
      value: String(summary.klaim_pending),
      detail: `${summary.klaim_pending} pending`,
      hint: 'Perlu ditinjau',
    },
    {
      icon: Wallet,
      label: 'Klaim Disetujui',
      value: formatCurrency(summary.total_nominal_disetujui),
      detail: `${summary.klaim_disetujui} klaim`,
      hint: 'Telah disetujui',
    },
  ]

  return (
    <>
      <PageHeader
        title={`Selamat datang, ${user?.nama.split(' ')[0] ?? 'Pengguna'}`}
        description="Berikut ringkasan operasional casemix rumah sakit hari ini."
        icon={BriefcaseMedical}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <article key={card.label} className="rounded-md border border-[#E5E2DB] bg-white p-5 shadow-card">
              <div className="grid h-[38px] w-[38px] place-items-center rounded-md bg-[#EDF1F4] text-primary">
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </div>
              <div className="mt-5 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#6B7280]">{card.label}</p>
                  <p className="mt-1 truncate text-[26px] font-semibold tracking-[-0.03em] text-slate-900">
                    {card.value}
                  </p>
                </div>
                <div className="mb-1 shrink-0 text-right text-[11px] text-[#6B7280]">
                  <strong className="font-semibold text-primary">{card.hint}</strong>
                  <br />
                  {card.detail}
                </div>
              </div>
            </article>
          )
        })}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Panel className="min-w-0 overflow-hidden">
          <PanelHead
            title="Tren Klaim Bulanan"
            description="Nilai klaim yang diajukan dan disetujui 12 bulan terakhir"
          />
          <ClaimTrendChart data={summary.monthly_trend} />
        </Panel>

        <Panel>
          <PanelHead title="Status Klaim" description="Distribusi seluruh berkas klaim aktif" />
          <div className="flex flex-wrap items-center justify-center gap-7 px-5 py-6">
            <div
              className="relative grid h-[138px] w-[138px] shrink-0 place-items-center rounded-full"
              style={{ background: `conic-gradient(${donutStops.join(', ')})` }}
              role="img"
              aria-label={`Total ${summary.total_klaim} klaim`}
            >
              <div className="grid h-[106px] w-[106px] place-items-center rounded-full bg-white text-center">
                <div>
                  <strong className="block text-[21px] font-semibold text-[#1F2937]">{summary.total_klaim}</strong>
                  <span className="text-[11px] text-[#6B7280]">Total klaim</span>
                </div>
              </div>
            </div>
            <div className="min-w-[130px] space-y-3.5">
              {STATUS_ROWS.map((row) => (
                <div key={row.key} className="flex items-center gap-3">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: row.color }} />
                  <span className="flex-1 text-xs text-[#6B7280]">{row.label}</span>
                  <b className="text-xs font-semibold text-[#1F2937]">
                    {Math.round((summary[row.key] / total) * 100)}%
                  </b>
                </div>
              ))}
            </div>
          </div>
          <div className="border-t border-slate-100 px-5 py-4 text-center">
            <Link href="/klaim" className="text-xs font-semibold text-primary hover:underline">
              Lihat detail klaim &rarr;
            </Link>
          </div>
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Panel className="min-w-0 overflow-hidden">
          <PanelHead
            title="Klaim Terbaru"
            description="Pembaruan berkas klaim terakhir"
            action={
              <Link href="/klaim" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary">
                Lihat semua <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
          <div className="overflow-x-auto border-t border-[#E5E2DB]">
            <table className="w-full min-w-[620px] border-collapse text-left text-sm">
              <thead>
                <tr className="text-[11px] uppercase tracking-wide text-[#6B7280]">
                  <th scope="col" className="px-5 py-3 font-medium">Klaim</th>
                  <th scope="col" className="px-5 py-3 font-medium">Pasien</th>
                  <th scope="col" className="px-5 py-3 font-medium">INA-CBG</th>
                  <th scope="col" className="px-5 py-3 font-medium">Nominal</th>
                  <th scope="col" className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {summary.latest_claims.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-sm text-[#6B7280]">
                      Belum ada berkas klaim.
                    </td>
                  </tr>
                ) : (
                  summary.latest_claims.map((claim) => (
                    <tr key={claim.id_klaim} className="border-t border-[#E5E2DB] even:bg-[#FAF9F7] hover:bg-[#F1F2F1]">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-[#1F2937]">
                        <Link href={`/klaim/${claim.id_klaim}`} className="hover:text-primary hover:underline">
                          {claimCode(claim.id_klaim)}
                        </Link>
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-medium text-[#1F2937]">{claim.rekam.pasien.nama}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                          {claim.rekam.pasien.nik}
                        </p>
                      </td>
                      <td className="px-5 py-3">
                        <span className="rounded bg-[#EFEFEC] px-2 py-1 font-mono text-xs font-medium">
                          {claim.kode_cbgs}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-semibold text-slate-700">
                        {formatCurrency(Number(claim.nominal_klaim))}
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={claim.status_klaim} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-[#E5E2DB] px-5 py-3 text-xs text-[#6B7280]">
            {summary.latest_claims[0]
              ? `Pembaruan terakhir ${formatDate(summary.latest_claims[0].updated_at)}`
              : 'Belum ada pembaruan klaim'}
          </div>
        </Panel>

        <Panel>
          <PanelHead title="Diagnosis Terbanyak" description="5 diagnosis primer tahun berjalan" />
          {topDiseases.length ? (
            <TopDiseasesChart data={topDiseases} />
          ) : (
            <p className="px-5 pb-6 text-[13px] text-[#6B7280]">
              Belum ada diagnosis primer yang tercatat tahun ini.
            </p>
          )}
        </Panel>
      </div>
    </>
  )
}
