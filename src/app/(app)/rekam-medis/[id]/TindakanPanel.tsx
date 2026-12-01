'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Activity, Minus, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Panel, PanelHead } from '@/components/layout/PageChrome'
import { apiFetch } from '@/lib/apiClient'
import { formatCurrency } from '@/lib/format'

interface TindakanRow {
  id_detail: number
  kode_tindakan: string
  nama_tindakan: string
  tarif_standar: number
  jumlah: number
  subtotal: number
}

interface TindakanOption {
  kode_tindakan: string
  nama_tindakan: string
  tarif_standar: number
}

export function TindakanPanel({
  rekamId,
  items,
  canEdit,
  locked,
}: {
  rekamId: number
  items: TindakanRow[]
  canEdit: boolean
  locked: boolean
}) {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [jumlah, setJumlah] = useState('1')
  const [options, setOptions] = useState<TindakanOption[]>([])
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
        const data = await apiFetch<TindakanOption[]>(
          `/api/v1/master/icd9?q=${encodeURIComponent(code.trim())}`,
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

  const total = items.reduce((sum, row) => sum + row.subtotal, 0)

  async function add() {
    setBusy(true)
    setError('')
    try {
      await apiFetch(`/api/v1/rekam-medis/${rekamId}/tindakan`, {
        method: 'POST',
        body: JSON.stringify({ kode_tindakan: code.trim(), jumlah: Number(jumlah) }),
      })
      setCode('')
      setJumlah('1')
      setOptions([])
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambahkan tindakan')
    } finally {
      setBusy(false)
    }
  }

  async function updateQuantity(id: number, value: number) {
    if (value < 1) return
    setBusy(true)
    setError('')
    try {
      await apiFetch(`/api/v1/rekam-medis/${rekamId}/tindakan/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ jumlah: value }),
      })
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui tindakan')
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: number) {
    setBusy(true)
    setError('')
    try {
      await apiFetch(`/api/v1/rekam-medis/${rekamId}/tindakan/${id}`, { method: 'DELETE' })
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus tindakan')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel>
      <PanelHead
        title="Tindakan Medis (ICD-9 CM)"
        description="Tindakan menjadi dasar rekomendasi kelompok INA-CBGs."
        action={
          <span className="rounded-full bg-[#EDF1F4] px-3 py-1 text-xs font-semibold text-primary">
            {items.length} tindakan
          </span>
        }
      />
      <div className="overflow-x-auto border-t border-[#E5E2DB]">
        <table className="w-full min-w-[520px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[#FAF9F7] text-[11px] uppercase tracking-wide text-[#6B7280]">
              <th scope="col" className="px-5 py-2.5 font-medium">Kode</th>
              <th scope="col" className="px-5 py-2.5 font-medium">Tindakan</th>
              <th scope="col" className="px-5 py-2.5 text-right font-medium">Tarif</th>
              <th scope="col" className="px-5 py-2.5 text-center font-medium">Jumlah</th>
              <th scope="col" className="px-5 py-2.5 text-right font-medium">Subtotal</th>
              {canEdit && !locked ? <th scope="col" className="px-5 py-2.5" /> : null}
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={canEdit && !locked ? 6 : 5} className="px-5 py-8 text-center text-[#6B7280]">
                  Belum ada tindakan tercatat.
                </td>
              </tr>
            ) : (
              items.map((row) => (
                <tr key={row.id_detail} className="border-t border-[#E5E2DB]">
                  <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-slate-600">
                    {row.kode_tindakan}
                  </td>
                  <td className="px-5 py-3 text-[#1F2937]">{row.nama_tindakan}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right text-slate-600">
                    {formatCurrency(row.tarif_standar)}
                  </td>
                  <td className="px-5 py-3">
                    {canEdit && !locked ? (
                      <div className="mx-auto flex w-[92px] items-center justify-between rounded-md border border-[#E5E2DB] bg-white">
                        <button
                          type="button"
                          onClick={() => updateQuantity(row.id_detail, row.jumlah - 1)}
                          disabled={busy || row.jumlah <= 1}
                          className="grid h-7 w-7 place-items-center text-slate-500 hover:text-primary disabled:opacity-30"
                          aria-label="Kurangi jumlah"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-xs font-semibold">{row.jumlah}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(row.id_detail, row.jumlah + 1)}
                          disabled={busy}
                          className="grid h-7 w-7 place-items-center text-slate-500 hover:text-primary disabled:opacity-30"
                          aria-label="Tambah jumlah"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <p className="text-center text-slate-600">{row.jumlah}</p>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-slate-700">
                    {formatCurrency(row.subtotal)}
                  </td>
                  {canEdit && !locked ? (
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => remove(row.id_detail)}
                        disabled={busy}
                        className="grid h-8 w-8 place-items-center rounded-md text-slate-400 hover:bg-[#FDF2F2] hover:text-[#B54245]"
                        aria-label={`Hapus tindakan ${row.kode_tindakan}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
          {items.length > 0 ? (
            <tfoot>
              <tr className="border-t border-[#E5E2DB] bg-[#FAF9F7]">
                <td colSpan={4} className="px-5 py-3 text-right text-[13px] font-medium text-[#6B7280]">
                  Total tarif tindakan
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right text-sm font-semibold text-primary">
                  {formatCurrency(total)}
                </td>
                {canEdit && !locked ? <td /> : null}
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>

      {canEdit && !locked ? (
        <div className="border-t border-[#E5E2DB] bg-[#FAF9F7] px-5 py-4">
          <p className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-slate-700">
            <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
            Tambah tindakan
          </p>
          <div className="grid gap-2 sm:grid-cols-[1fr_90px_auto]">
            <div className="relative">
              <Input
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="Kode atau nama tindakan (min. 2 karakter)"
                aria-label="Kode tindakan"
              />
              {options.length > 0 ? (
                <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-[#E5E2DB] bg-white shadow-lg">
                  {options.map((option) => (
                    <li key={option.kode_tindakan}>
                      <button
                        type="button"
                        className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs hover:bg-[#F7F6F3]"
                        onClick={() => {
                          setCode(option.kode_tindakan)
                          setOptions([])
                        }}
                      >
                        <span className="font-mono font-semibold text-primary">{option.kode_tindakan}</span>
                        <span className="text-slate-600">{option.nama_tindakan}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <Input
              type="number"
              min={1}
              value={jumlah}
              onChange={(event) => setJumlah(event.target.value)}
              aria-label="Jumlah tindakan"
            />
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
