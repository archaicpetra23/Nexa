'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { CreditCard, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Panel, PanelHead } from '@/components/layout/PageChrome'
import { apiFetch } from '@/lib/apiClient'
import { formatCurrency } from '@/lib/format'

interface TarifOption {
  kode_cbgs: string
  deskripsi: string
  tarif: number
}

interface Recommendation {
  recommended: {
    kode_cbgs: string
    deskripsi: string
    tarif: number
    matched_tindakan: string | null
  } | null
  alternatives: Array<{ kode_cbgs: string; deskripsi: string; tarif: number }>
}

export function CreateClaimPanel({
  rekamId,
  primaryCode,
  tindakanCodes,
  canCreate,
}: {
  rekamId: number
  primaryCode: string | null
  tindakanCodes: string[]
  canCreate: boolean
}) {
  const router = useRouter()
  const [tariffs, setTariffs] = useState<TarifOption[]>([])
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null)
  const [selected, setSelected] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!canCreate || !primaryCode) return
    let active = true
    Promise.all([
      apiFetch<TarifOption[]>('/api/v1/master/cbg'),
      apiFetch<Recommendation>(
        `/api/v1/master/cbg-recommendation?icd10_primer=${encodeURIComponent(primaryCode)}&tindakan=${encodeURIComponent(tindakanCodes.join(','))}`,
      ),
    ])
      .then(([tarifData, recommendationData]) => {
        if (!active) return
        setTariffs(tarifData)
        setRecommendation(recommendationData)
        if (recommendationData.recommended) setSelected(recommendationData.recommended.kode_cbgs)
      })
      .catch(() => {
        if (active) setError('Gagal memuat rekomendasi INA-CBGs')
      })
    return () => {
      active = false
    }
  }, [canCreate, primaryCode, tindakanCodes])

  async function create() {
    setBusy(true)
    setError('')
    try {
      const data = await apiFetch<{ id_klaim: number }>('/api/v1/klaim', {
        method: 'POST',
        body: JSON.stringify({ id_rekam: rekamId, kode_cbgs: selected }),
      })
      router.push(`/klaim/${data.id_klaim}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membentuk berkas klaim')
    } finally {
      setBusy(false)
    }
  }

  if (!canCreate) {
    return (
      <Panel>
        <PanelHead title="Berkas Klaim" description="Belum dibentuk oleh petugas casemix" />
        <p className="border-t border-[#E5E2DB] px-5 py-5 text-[13px] text-[#6B7280]">
          Rekam medis ini belum memiliki berkas klaim INA-CBGs.
        </p>
      </Panel>
    )
  }

  return (
    <Panel>
      <PanelHead
        title="Bentuk Berkas Klaim"
        description="Rekomendasi dihitung dari diagnosis primer dan tindakan."
      />
      <div className="border-t border-[#E5E2DB] px-5 py-4">
        {!primaryCode ? (
          <p className="rounded-md border border-[#FBF3E5] bg-[#FDF9F1] px-3 py-2 text-[13px] text-[#B7791F]">
            Tetapkan diagnosis primer terlebih dahulu sebelum membentuk klaim.
          </p>
        ) : (
          <>
            {recommendation?.recommended ? (
              <div className="mb-4 rounded-md border border-[#CFE3D6] bg-[#F4FAF6] px-3 py-3">
                <p className="flex items-center gap-1.5 text-[12px] font-semibold text-[#2F7A4F]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Rekomendasi sistem
                </p>
                <p className="mt-1 text-sm font-semibold text-[#1F2937]">
                  {recommendation.recommended.kode_cbgs} &middot; {formatCurrency(recommendation.recommended.tarif)}
                </p>
                <p className="text-xs text-slate-600">{recommendation.recommended.deskripsi}</p>
              </div>
            ) : (
              <p className="mb-4 rounded-md border border-[#FBF3E5] bg-[#FDF9F1] px-3 py-2 text-[13px] text-[#B7791F]">
                Belum ada aturan CBG yang cocok. Pilih kode INA-CBGs secara manual.
              </p>
            )}

            <Label htmlFor="kode_cbgs" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Kode INA-CBGs <span className="text-[#B54245]">*</span>
            </Label>
            <Select
              id="kode_cbgs"
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
            >
              <option value="">Pilih kode INA-CBGs</option>
              {tariffs.map((tarif) => (
                <option key={tarif.kode_cbgs} value={tarif.kode_cbgs}>
                  {tarif.kode_cbgs} - {tarif.deskripsi} ({formatCurrency(tarif.tarif)})
                </option>
              ))}
            </Select>

            <Button type="button" className="mt-3 w-full" onClick={create} disabled={busy || !selected}>
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              {busy ? 'Membentuk...' : 'Bentuk Berkas Klaim'}
            </Button>
            {error ? <p className="mt-2 text-xs text-[#B54245]">{error}</p> : null}
            <p className="mt-3 text-[11px] text-slate-400">
              Nominal klaim diambil otomatis dari master tarif INA-CBGs dan tidak dapat diubah manual.
            </p>
          </>
        )}
      </div>
    </Panel>
  )
}

export function ClaimSummary({
  claim,
}: {
  claim: {
    id_klaim: number
    kode_cbgs: string
    deskripsi_cbgs: string
    status_klaim: string
    nominal_klaim: number
    alasan_pending_tolak: string | null
    tanggal_klaim: string
    petugas: string
  }
}) {
  return (
    <Panel>
      <PanelHead
        title="Berkas Klaim"
        description="Berkas INA-CBGs yang telah dibentuk"
        action={
          <Link
            href={`/klaim/${claim.id_klaim}`}
            className="text-[13px] font-semibold text-primary hover:underline"
          >
            Buka klaim
          </Link>
        }
      />
      <dl className="divide-y divide-[#E5E2DB] border-t border-[#E5E2DB] text-sm">
        <div className="flex items-center justify-between gap-3 px-5 py-3">
          <dt className="text-[13px] text-[#6B7280]">Kode INA-CBGs</dt>
          <dd className="rounded bg-[#EFEFEC] px-2 py-1 font-mono text-xs font-semibold text-[#1F2937]">
            {claim.kode_cbgs}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 px-5 py-3">
          <dt className="text-[13px] text-[#6B7280]">Deskripsi</dt>
          <dd className="max-w-[60%] text-right text-[13px] font-medium text-[#1F2937]">
            {claim.deskripsi_cbgs}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 px-5 py-3">
          <dt className="text-[13px] text-[#6B7280]">Nominal</dt>
          <dd className="text-[13px] font-semibold text-primary">{formatCurrency(claim.nominal_klaim)}</dd>
        </div>
        <div className="flex items-center justify-between gap-3 px-5 py-3">
          <dt className="text-[13px] text-[#6B7280]">Petugas casemix</dt>
          <dd className="text-[13px] font-medium text-[#1F2937]">{claim.petugas}</dd>
        </div>
        {claim.alasan_pending_tolak ? (
          <div className="px-5 py-3">
            <dt className="text-[13px] text-[#6B7280]">Catatan status</dt>
            <dd className="mt-1 rounded-md border border-[#FBF3E5] bg-[#FDF9F1] px-3 py-2 text-[13px] text-[#B7791F]">
              {claim.alasan_pending_tolak}
            </dd>
          </div>
        ) : null}
      </dl>
    </Panel>
  )
}
