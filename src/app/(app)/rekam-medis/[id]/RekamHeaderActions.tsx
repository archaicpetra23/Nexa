'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { apiFetch } from '@/lib/apiClient'

export function RekamHeaderActions({
  rekamId,
  initial,
}: {
  rekamId: number
  initial: {
    jenis_perawatan: string
    tanggal_pulang: string | null
    keluhan: string
    catatan: string | null
  }
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    jenis_perawatan: initial.jenis_perawatan,
    tanggal_pulang: initial.tanggal_pulang ? initial.tanggal_pulang.slice(0, 10) : '',
    keluhan: initial.keluhan,
    catatan: initial.catatan ?? '',
  })

  async function save() {
    setBusy(true)
    setError('')
    try {
      await apiFetch(`/api/v1/rekam-medis/${rekamId}`, {
        method: 'PUT',
        body: JSON.stringify({
          jenis_perawatan: form.jenis_perawatan,
          tanggal_pulang: form.tanggal_pulang || null,
          keluhan: form.keluhan,
          catatan: form.catatan || null,
        }),
      })
      setOpen(false)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui kunjungan')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <Pencil className="h-4 w-4" aria-hidden="true" />
        Perbarui Kunjungan
      </Button>
      <Dialog
        open={open}
        title="Perbarui Kunjungan"
        description="Perubahan tercatat pada audit trail sistem."
        onClose={() => setOpen(false)}
        width="max-w-xl"
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="button" onClick={save} disabled={busy}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="edit-jenis" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Jenis Perawatan
            </Label>
            <Select
              id="edit-jenis"
              value={form.jenis_perawatan}
              onChange={(event) => setForm({ ...form, jenis_perawatan: event.target.value })}
            >
              <option value="rawat_jalan">Rawat Jalan</option>
              <option value="rawat_inap">Rawat Inap</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="edit-pulang" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Tanggal Pulang
            </Label>
            <Input
              id="edit-pulang"
              type="date"
              value={form.tanggal_pulang}
              onChange={(event) => setForm({ ...form, tanggal_pulang: event.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="edit-keluhan" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Keluhan Utama
            </Label>
            <Textarea
              id="edit-keluhan"
              rows={3}
              value={form.keluhan}
              onChange={(event) => setForm({ ...form, keluhan: event.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="edit-catatan" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Catatan
            </Label>
            <Textarea
              id="edit-catatan"
              rows={2}
              value={form.catatan}
              onChange={(event) => setForm({ ...form, catatan: event.target.value })}
            />
          </div>
        </div>
        {error ? (
          <p className="mt-4 rounded-md border border-[#F0CFD0] bg-[#FDF2F2] px-3 py-2 text-sm text-[#B54245]">
            {error}
          </p>
        ) : null}
      </Dialog>
    </>
  )
}
