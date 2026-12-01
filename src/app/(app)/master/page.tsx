import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Database, Search } from 'lucide-react'
import { PageHeader, Panel, PanelHead } from '@/components/layout/PageChrome'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { getCurrentUser } from '@/lib/auth'
import { masterService } from '@/services/masterService'
import { formatCurrency } from '@/lib/format'
import { readParam } from '@/lib/searchParams'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Master Medis' }

const TABS = [
  { key: 'icd10', label: 'Diagnosis ICD-10' },
  { key: 'icd9', label: 'Tindakan ICD-9 CM' },
  { key: 'cbg', label: 'Tarif INA-CBGs' },
] as const

export default async function MasterPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>
}) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const tabParam = readParam(searchParams, 'tab', 'icd10')
  const tab = TABS.some((item) => item.key === tabParam) ? tabParam : 'icd10'
  const query = readParam(searchParams, 'q')

  const [icd10, icd9, tariffs] = await Promise.all([
    tab === 'icd10' && query.trim().length >= 2 ? masterService.searchIcd10(query) : [],
    tab === 'icd9' && query.trim().length >= 2 ? masterService.searchIcd9(query) : [],
    tab === 'cbg' ? masterService.tarifList() : [],
  ])

  const filteredTariffs = tariffs.filter((row) => {
    if (!query.trim()) return true
    const needle = query.trim().toLowerCase()
    return (
      row.kode_cbgs.toLowerCase().includes(needle) ||
      row.deskripsi.toLowerCase().includes(needle)
    )
  })

  return (
    <>
      <PageHeader
        title="Master Medis"
        description="Referensi kode diagnosis, tindakan, dan tarif INA-CBGs yang berlaku."
        icon={Database}
        eyebrow="Data Master"
      />

      <div className="mb-4 flex flex-wrap gap-1 rounded-md border border-[#E5E2DB] bg-white p-1">
        {TABS.map((item) => (
          <Link
            key={item.key}
            href={`/master?tab=${item.key}`}
            className={cn(
              'rounded px-3 py-2 text-[13px] font-medium transition-colors',
              tab === item.key
                ? 'bg-primary text-white'
                : 'text-slate-600 hover:bg-[#F1F2F1] hover:text-slate-800',
            )}
          >
            {item.label}
          </Link>
        ))}
      </div>

      <form method="get" className="mb-4 flex flex-col gap-2 sm:flex-row">
        <input type="hidden" name="tab" value={tab} />
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <Input
            name="q"
            defaultValue={query}
            placeholder={
              tab === 'cbg'
                ? 'Cari kode atau deskripsi INA-CBGs...'
                : 'Ketik minimal 2 karakter kode atau nama...'
            }
            className="pl-9"
            aria-label="Cari master medis"
          />
        </div>
        <Button type="submit" variant="outline">
          Cari
        </Button>
      </form>

      {tab === 'icd10' ? (
        <Panel>
          <PanelHead
            title="Katalog Diagnosis ICD-10"
            description={
              query.trim().length < 2
                ? 'Masukkan minimal 2 karakter untuk mencari.'
                : `${icd10.length} hasil untuk "${query}"`
            }
          />
          <div className="overflow-x-auto border-t border-[#E5E2DB]">
            <table className="w-full min-w-[520px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#FAF9F7] text-[11px] uppercase tracking-wide text-[#6B7280]">
                  <th scope="col" className="px-5 py-3 font-medium">Kode ICD-10</th>
                  <th scope="col" className="px-5 py-3 font-medium">Nama Diagnosis</th>
                </tr>
              </thead>
              <tbody>
                {icd10.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="px-5 py-10 text-center text-[#6B7280]">
                      {query.trim().length < 2
                        ? 'Belum ada pencarian.'
                        : 'Tidak ada diagnosis yang cocok.'}
                    </td>
                  </tr>
                ) : (
                  icd10.map((row) => (
                    <tr key={row.kode_icd10} className="border-t border-[#E5E2DB]">
                      <td className="whitespace-nowrap px-5 py-3">
                        <span className="rounded bg-[#EFEFEC] px-2 py-1 font-mono text-xs font-semibold">
                          {row.kode_icd10}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-[#1F2937]">{row.nama_diagnosis}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {tab === 'icd9' ? (
        <Panel>
          <PanelHead
            title="Katalog Tindakan ICD-9 CM"
            description={
              query.trim().length < 2
                ? 'Masukkan minimal 2 karakter untuk mencari.'
                : `${icd9.length} hasil untuk "${query}"`
            }
          />
          <div className="overflow-x-auto border-t border-[#E5E2DB]">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#FAF9F7] text-[11px] uppercase tracking-wide text-[#6B7280]">
                  <th scope="col" className="px-5 py-3 font-medium">Kode Tindakan</th>
                  <th scope="col" className="px-5 py-3 font-medium">Nama Tindakan</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">Tarif Standar</th>
                </tr>
              </thead>
              <tbody>
                {icd9.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-5 py-10 text-center text-[#6B7280]">
                      {query.trim().length < 2
                        ? 'Belum ada pencarian.'
                        : 'Tidak ada tindakan yang cocok.'}
                    </td>
                  </tr>
                ) : (
                  icd9.map((row) => (
                    <tr key={row.kode_tindakan} className="border-t border-[#E5E2DB]">
                      <td className="whitespace-nowrap px-5 py-3">
                        <span className="rounded bg-[#EFEFEC] px-2 py-1 font-mono text-xs font-semibold">
                          {row.kode_tindakan}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-[#1F2937]">{row.nama_tindakan}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-slate-700">
                        {formatCurrency(row.tarif_standar)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {tab === 'cbg' ? (
        <Panel>
          <PanelHead
            title="Master Tarif INA-CBGs"
            description={`${filteredTariffs.length} kelompok tarif tersedia`}
          />
          <div className="overflow-x-auto border-t border-[#E5E2DB]">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#FAF9F7] text-[11px] uppercase tracking-wide text-[#6B7280]">
                  <th scope="col" className="px-5 py-3 font-medium">Kode INA-CBGs</th>
                  <th scope="col" className="px-5 py-3 font-medium">Deskripsi Kelompok</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">Tarif</th>
                </tr>
              </thead>
              <tbody>
                {filteredTariffs.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-5 py-10 text-center text-[#6B7280]">
                      Tidak ada tarif yang cocok.
                    </td>
                  </tr>
                ) : (
                  filteredTariffs.map((row) => (
                    <tr key={row.kode_cbgs} className="border-t border-[#E5E2DB]">
                      <td className="whitespace-nowrap px-5 py-3">
                        <span className="rounded bg-[#EFEFEC] px-2 py-1 font-mono text-xs font-semibold">
                          {row.kode_cbgs}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-[#1F2937]">{row.deskripsi}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-slate-700">
                        {formatCurrency(row.tarif)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}
    </>
  )
}
