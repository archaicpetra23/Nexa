import { redirect } from 'next/navigation'
import { BarChart3, Download, FileSpreadsheet, Filter } from 'lucide-react'
import { PageHeader, Panel, PanelHead } from '@/components/layout/PageChrome'
import { ClaimTrendChart, TopDiseasesChart } from '@/components/dashboard/DashboardCharts'
import { getCurrentUser } from '@/lib/auth'
import { analyticsService } from '@/services/analyticsService'
import { formatCurrency } from '@/lib/format'
import { readParam } from '@/lib/searchParams'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Laporan & Analitik' }

const STATUS_ROWS = [
  { key: 'klaim_disetujui', label: 'Disetujui', color: '#2F7A4F' },
  { key: 'klaim_pending', label: 'Pending', color: '#B7791F' },
  { key: 'klaim_draft', label: 'Draft', color: '#9CA3AF' },
  { key: 'klaim_ditolak', label: 'Ditolak', color: '#B54245' },
] as const

export default async function LaporanPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>
}) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const yearParam = Number(readParam(searchParams, 'year', String(new Date().getFullYear())))
  const year =
    Number.isInteger(yearParam) && yearParam >= 2000 && yearParam <= 2100
      ? yearParam
      : new Date().getFullYear()

  const [summary, topDiseases] = await Promise.all([
    analyticsService.summary(),
    analyticsService.topDiseases(8, year),
  ])

  const total = summary.total_klaim || 1

  return (
    <>
      <PageHeader
        title="Laporan & Analitik"
        description="Ringkasan kinerja casemix, tren klaim, dan diagnosis terbanyak."
        icon={BarChart3}
        eyebrow="Analitik"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <form method="get" className="flex items-center gap-2">
              <label htmlFor="year" className="flex items-center gap-1.5 text-[13px] text-[#6B7280]">
                <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                Tahun
              </label>
              <select
                id="year"
                name="year"
                defaultValue={year}
                className="h-9 rounded-md border border-[#E5E2DB] bg-white px-2.5 text-[13px] text-slate-700"
              >
                {[0, 1, 2, 3, 4].map((offset) => {
                  const option = new Date().getFullYear() - offset
                  return (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  )
                })}
              </select>
              <button
                type="submit"
                className="h-9 rounded-md border border-[#E5E2DB] bg-white px-3 text-[13px] font-medium text-slate-600 hover:bg-[#F7F6F3]"
              >
                Terapkan
              </button>
            </form>
            <a
              href="/api/v1/analytics/export-klaim?format=csv&status=all"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-[13px] font-medium text-white hover:bg-primary-hover"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Ekspor CSV
            </a>
          </div>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Total Pasien" value={summary.total_pasien.toLocaleString('id-ID')} detail="Pasien aktif" />
        <SummaryCard label="Total Klaim" value={summary.total_klaim.toLocaleString('id-ID')} detail="Seluruh status" />
        <SummaryCard
          label="Nilai Disetujui"
          value={formatCurrency(summary.total_nominal_disetujui)}
          detail={`${summary.klaim_disetujui} klaim`}
        />
        <SummaryCard
          label="Tingkat Persetujuan"
          value={`${Math.round((summary.klaim_disetujui / total) * 100)}%`}
          detail="Dari total berkas klaim"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Panel className="min-w-0 overflow-hidden">
          <PanelHead
            title="Tren Nilai Klaim"
            description="Nilai diajukan dan disetujui 12 bulan terakhir"
          />
          <ClaimTrendChart data={summary.monthly_trend} />
        </Panel>

        <Panel>
          <PanelHead title="Distribusi Status" description={`${summary.total_klaim} berkas klaim`} />
          <div className="space-y-3 px-5 py-5">
            {STATUS_ROWS.map((row) => {
              const value = summary[row.key]
              const percent = Math.round((value / total) * 100)
              return (
                <div key={row.key}>
                  <div className="mb-1 flex items-center justify-between gap-3 text-[13px]">
                    <span className="flex items-center gap-2 text-[#1F2937]">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: row.color }} />
                      {row.label}
                    </span>
                    <span className="font-semibold text-[#1F2937]">
                      {value} <span className="text-xs font-normal text-slate-400">({percent}%)</span>
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#EFEFEC]">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${percent}%`, backgroundColor: row.color }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Panel>
          <PanelHead
            title="Diagnosis Primer Terbanyak"
            description={`${topDiseases.length} diagnosis teratas tahun ${year}`}
          />
          {topDiseases.length === 0 ? (
            <p className="border-t border-[#E5E2DB] px-5 py-8 text-[13px] text-[#6B7280]">
              Belum ada diagnosis primer pada tahun {year}.
            </p>
          ) : (
            <TopDiseasesChart data={topDiseases} />
          )}
        </Panel>

        <Panel>
          <PanelHead title="Ekspor Laporan" description="Unduh data klaim untuk pelaporan eksternal" />
          <div className="space-y-3 border-t border-[#E5E2DB] px-5 py-4">
            <ExportRow
              title="Seluruh klaim"
              description="Semua status klaim dalam format CSV"
              href="/api/v1/analytics/export-klaim?format=csv&status=all"
            />
            <ExportRow
              title="Klaim disetujui"
              description="Berkas siap ditagihkan ke BPJS"
              href="/api/v1/analytics/export-klaim?format=csv&status=disetujui"
            />
            <ExportRow
              title="Klaim pending"
              description="Berkas menunggu verifikasi"
              href="/api/v1/analytics/export-klaim?format=csv&status=pending"
            />
            <ExportRow
              title="Format JSON"
              description="Untuk integrasi sistem lain"
              href="/api/v1/analytics/export-klaim?format=json&status=all"
            />
          </div>
        </Panel>
      </div>
    </>
  )
}

function SummaryCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <article className="rounded-md border border-[#E5E2DB] bg-white p-5 shadow-card">
      <p className="text-xs font-medium text-[#6B7280]">{label}</p>
      <p className="mt-1.5 truncate text-[24px] font-semibold tracking-[-0.02em] text-slate-900">{value}</p>
      <p className="mt-1 text-[11px] text-slate-400">{detail}</p>
    </article>
  )
}

function ExportRow({ title, description, href }: { title: string; description: string; href: string }) {
  return (
    <a
      href={href}
      className="flex items-center gap-3 rounded-md border border-[#E5E2DB] px-3 py-2.5 transition-colors hover:border-primary/40 hover:bg-[#F7F6F3]"
    >
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#EDF1F4] text-primary">
        <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-[#1F2937]">{title}</span>
        <span className="block truncate text-[11px] text-slate-400">{description}</span>
      </span>
      <Download className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
    </a>
  )
}
