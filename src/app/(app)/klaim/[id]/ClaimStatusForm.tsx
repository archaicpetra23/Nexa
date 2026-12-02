'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Panel, PanelHead } from '@/components/layout/PageChrome'
import { apiFetch } from '@/lib/apiClient'

const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  pending: 'Pending',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
}

export function ClaimStatusForm({
  klaimId,
  currentStatus,
  allowed,
}: {
  klaimId: number
  currentStatus: string
  allowed: readonly string[]
}) {
  const router = useRouter()
  const [target, setTarget] = useState(allowed[0] ?? '')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const requiresReason = target === 'pending' || target === 'ditolak'

  async function submit() {
    setBusy(true)
    setError('')
    try {
      await apiFetch(`/api/v1/klaim/${klaimId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status_klaim: target,
          alasan_pending_tolak: requiresReason ? reason : undefined,
        }),
      })
      setReason('')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui status klaim')
    } finally {
      setBusy(false)
    }
  }

  if (allowed.length === 0) {
    return (
      <Panel>
        <PanelHead title="Status Klaim" description="Klaim telah mencapai status terminal." />
        <div className="flex items-start gap-2 border-t border-[#E5E2DB] px-5 py-4 text-[13px] text-[#2F7A4F]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Klaim berstatus {STATUS_LABELS[currentStatus] ?? currentStatus} tidak dapat diubah lagi.
        </div>
      </Panel>
    )
  }

  return (
    <Panel>
      <PanelHead
        title="Perbarui Status Klaim"
        description="Transisi status mengikuti alur verifikasi casemix atau admin."
      />
      <div className="space-y-3 border-t border-[#E5E2DB] px-5 py-4">
        <div>
          <Label htmlFor="status-target" className="mb-1.5 block text-[13px] font-medium text-slate-700">
            Status berikutnya
          </Label>
          <Select
            id="status-target"
            value={target}
            onChange={(event) => setTarget(event.target.value)}
          >
            {allowed.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status] ?? status}
              </option>
            ))}
          </Select>
        </div>

        {requiresReason ? (
          <div>
            <Label htmlFor="reason" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Alasan <span className="text-[#B54245]">*</span>
            </Label>
            <Textarea
              id="reason"
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={
                target === 'pending'
                  ? 'Contoh: Berkas laboratorium belum lengkap'
                  : 'Contoh: Kode INA-CBGs tidak sesuai diagnosis'
              }
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Alasan wajib diisi dan akan tampil pada riwayat berkas klaim.
            </p>
          </div>
        ) : null}

        <Button
          type="button"
          onClick={submit}
          disabled={busy || !target || (requiresReason && reason.trim().length === 0)}
          className="w-full"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          {busy ? 'Memproses...' : `Ubah ke ${STATUS_LABELS[target] ?? target}`}
        </Button>

        {error ? (
          <p className="rounded-md border border-[#F0CFD0] bg-[#FDF2F2] px-3 py-2 text-xs text-[#B54245]">
            {error}
          </p>
        ) : null}
      </div>
    </Panel>
  )
}
