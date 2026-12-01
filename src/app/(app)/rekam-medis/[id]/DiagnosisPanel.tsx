'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Stethoscope, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Panel, PanelHead } from '@/components/layout/PageChrome'
import { apiFetch } from '@/lib/apiClient'

interface DiagnosisRow {
  id: number
  kode_icd10: string
  nama_diagnosis: string
  jenis: string
}

interface DiagnosisOption {
  kode_icd10: string
  nama_diagnosis: string
}

export function DiagnosisPanel({
  rekamId,
  items,
  canEdit,
  locked,
}: {
  rekamId: number
  items: DiagnosisRow[]
  canEdit: boolean
  locked: boolean
}) {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [jenis, setJenis] = useState('sekunder')
  const [options, setOptions] = useState<DiagnosisOption[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (code.trim().length < 2) {
      setOptions([])
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const data = await apiFetch<DiagnosisOption[]>(
          `/api/v1/master/icd10?q=${encodeURIComponent(code.trim())}`,
          { signal: controller.signal },
        )
        setOptions(data)
      } catch {
        setOptions([])
      }
    }, 250)
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [code])

  async function add() {
    setBusy(true)
    setError('')
    try {
      await apiFetch(`/api/v1/rekam-medis/${rekamId}/diagnosis`, {
        method: 'POST',
        body: JSON.stringify({ kode_icd10: code.trim(), jenis }),
      })
      setCode('')
      setOptions([])
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambahkan diagnosis')
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: number) {
    setBusy(true)
    setError('')
    try {
      await apiFetch(`/api/v1/rekam-medis/${rekamId}/diagnosis/${id}`, { method: 'DELETE' })
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus diagnosis')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel>
      <PanelHead
        title="Diagnosis ICD-10"
        description="Diagnosis primer wajib ditetapkan sebelum klaim dibentuk."
        action={
          <span className="rounded-full bg-[#EDF1F4] px-3 py-1 text-xs font-semibold text-primary">
            {items.length} diagnosis
          </span>
        }
      />
      <div className="border-t border-[#E5E2DB]">
        {items.length === 0 ? (
          <p className="px-5 py-6 text-[13px] text-[#6B7280]">
            Belum ada diagnosis tercatat pada kunjungan ini.
          </p>
        ) : (
          <ul className="divide-y divide-[#E5E2DB]">
            {items.map((row) => (
              <li key={row.id} className="flex items-center gap-3 px-5 py-3">
                <span className="inline-flex h-7 shrink-0 items-center rounded bg-[#EFEFEC] px-2 font-mono text-xs font-semibold text-[#1F2937]">
                  {row.kode_icd10}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-[#1F2937]">{row.nama_diagnosis}</p>
                  <p className="text-[11px] uppercase tracking-wide text-slate-400">{row.jenis}</p>
                </div>
                {row.jenis === 'primer' ? (
                  <span className="rounded-full bg-[#EAF4EE] px-2 py-0.5 text-[11px] font-semibold text-[#2F7A4F]">
                    Primer
                  </span>
                ) : null}
                {canEdit && !locked ? (
                  <button
                    type="button"
                    onClick={() => remove(row.id)}
                    disabled={busy}
                    className="grid h-8 w-8 place-items-center rounded-md text-slate-400 hover:bg-[#FDF2F2] hover:text-[#B54245]"
                    aria-label={`Hapus diagnosis ${row.kode_icd10}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      {canEdit && !locked ? (
        <div className="border-t border-[#E5E2DB] bg-[#FAF9F7] px-5 py-4">
          <p className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-slate-700">
            <Stethoscope className="h-4 w-4 text-primary" aria-hidden="true" />
            Tambah diagnosis
          </p>
          <div className="grid gap-2 sm:grid-cols-[1fr_170px_auto]">
            <div className="relative">
              <Input
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="Kode atau nama ICD-10 (min. 2 karakter)"
                aria-label="Kode ICD-10"
              />
              {options.length > 0 ? (
                <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-[#E5E2DB] bg-white shadow-lg">
                  {options.map((option) => (
                    <li key={option.kode_icd10}>
                      <button
                        type="button"
                        className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs hover:bg-[#F7F6F3]"
                        onClick={() => {
                          setCode(option.kode_icd10)
                          setOptions([])
                        }}
                      >
                        <span className="font-mono font-semibold text-primary">{option.kode_icd10}</span>
                        <span className="text-slate-600">{option.nama_diagnosis}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <div>
              <Label htmlFor="jenis-diagnosis" className="sr-only">
                Jenis diagnosis
              </Label>
              <Select
                id="jenis-diagnosis"
                value={jenis}
                onChange={(event) => setJenis(event.target.value)}
              >
                <option value="sekunder">Sekunder</option>
                <option value="primer">Primer</option>
              </Select>
            </div>
            <Button type="button" onClick={add} disabled={busy || code.trim().length === 0}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah
            </Button>
          </div>
          {error ? <p className="mt-2 text-xs text-[#B54245]">{error}</p> : null}
        </div>
      ) : null}
    </Panel>
  )
}
