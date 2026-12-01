'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { FolderOpen, Plus } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Panel, PanelHead, StatusBadge } from '@/components/layout/PageChrome'
import { Pagination } from '@/components/layout/Pagination'
import { apiFetch } from '@/lib/apiClient'
import { formatDate, patientCode, rekamCode } from '@/lib/format'

export interface RekamItem {
  id_rekam: number
  tanggal_kunjungan: string
  tanggal_pulang: string | null
  jenis_perawatan: string
  keluhan: string
  length_of_stay: number | null
  pasien: { id_pasien: number; nama: string; nik: string; no_bpjs: string | null; jenis_kelamin: string }
  dokter: { id_user: number; nama: string; profesi: string }
}

interface Doctor {
  id_user: number
  nama: string
  profesi: string
}

interface PatientOption {
  id_pasien: number
  nama: string
  nik: string
}

export function RekamMedisTable({
  items,
  total,
  page,
  limit,
  status,
  pasienId,
  doctors,
  canCreate,
}: {
  items: RekamItem[]
  total: number
  page: number
  limit: number
  status: string
  pasienId: string
  doctors: Doctor[]
  canCreate: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [patientQuery, setPatientQuery] = useState('')
  const [patientOptions, setPatientOptions] = useState<PatientOption[]>([])
  const [patient, setPatient] = useState<PatientOption | null>(null)
  const [form, setForm] = useState({
    id_dokter: doctors[0]?.id_user ? String(doctors[0].id_user) : '',
    tanggal_kunjungan: new Date().toISOString().slice(0, 10),
    jenis_perawatan: 'rawat_jalan',
    keluhan: '',
    catatan: '',
  })

  useEffect(() => {
    if (!open || patientQuery.trim().length < 2) {
      setPatientOptions([])
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const data = await apiFetch<{ items: PatientOption[] }>(
          `/api/v1/pasien?search=${encodeURIComponent(patientQuery.trim())}&limit=6`,
          { signal: controller.signal },
        )
        setPatientOptions(data.items)
      } catch {
        setPatientOptions([])
      }
    }, 250)
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [open, patientQuery])

  async function save() {
    setSaving(true)
    setError('')
    try {
      if (!patient) throw new Error('Pilih pasien terlebih dahulu')
      const created = await apiFetch<{ id_rekam: number }>('/api/v1/rekam-medis', {
        method: 'POST',
        body: JSON.stringify({
          id_pasien: patient.id_pasien,
          id_dokter: Number(form.id_dokter),
          tanggal_kunjungan: form.tanggal_kunjungan,
          jenis_perawatan: form.jenis_perawatan,
          keluhan: form.keluhan,
          catatan: form.catatan || undefined,
        }),
      })
      setOpen(false)
      router.push(`/rekam-medis/${created.id_rekam}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuka kunjungan')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:items-center">
        <form method="get" className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          {pasienId ? <input type="hidden" name="pasien_id" value={pasienId} /> : null}
          <p className="flex-1 text-[13px] text-[#6B7280]">
            Riwayat kunjungan seluruh pasien. Gunakan filter untuk mempersempit daftar.
          </p>
          <Select name="status" defaultValue={status} className="sm:w-[170px]" aria-label="Filter status">
            <option value="all">Semua status</option>
            <option value="aktif">Aktif</option>
            <option value="selesai">Selesai</option>
          </Select>
          <Button type="submit" variant="outline">
            Terapkan
          </Button>
        </form>
        {canCreate ? (
          <Button
            type="button"
            onClick={() => {
              setOpen(true)
              setError('')
              setPatient(null)
              setPatientQuery('')
            }}
            className="lg:ml-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Buka Kunjungan
          </Button>
        ) : null}
      </div>

      <Panel>
        <PanelHead
          title="Daftar Rekam Medis"
          description="Seluruh kunjungan pasien beserta status perawatan"
          action={
            <span className="rounded-full bg-[#EDF1F4] px-3 py-1 text-xs font-semibold text-primary">
              {total} kunjungan
            </span>
          }
        />
        <div className="overflow-x-auto border-t border-[#E5E2DB]">
          <table className="w-full min-w-[860px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[#FAF9F7] text-[11px] uppercase tracking-wide text-[#6B7280]">
                <th scope="col" className="px-5 py-3 font-medium">No. Rekam</th>
                <th scope="col" className="px-5 py-3 font-medium">Pasien</th>
                <th scope="col" className="px-5 py-3 font-medium">Tanggal</th>
                <th scope="col" className="px-5 py-3 font-medium">Perawatan</th>
                <th scope="col" className="px-5 py-3 font-medium">DPJP</th>
                <th scope="col" className="px-5 py-3 font-medium">LOS</th>
                <th scope="col" className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-[#6B7280]">
                    <FolderOpen className="mx-auto mb-2 h-6 w-6 text-slate-300" aria-hidden="true" />
                    Belum ada rekam medis pada filter ini.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id_rekam} className="border-t border-[#E5E2DB] hover:bg-[#FCFBF9]">
                    <td className="whitespace-nowrap px-5 py-3">
                      <Link
                        href={`/rekam-medis/${item.id_rekam}`}
                        className="font-mono text-xs font-semibold text-primary hover:underline"
                      >
                        {rekamCode(item.id_rekam)}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-[#1F2937]">{item.pasien.nama}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                        {item.pasien.nik} &middot; {patientCode(item.pasien.id_pasien)}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {formatDate(item.tanggal_kunjungan)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {item.jenis_perawatan === 'rawat_inap' ? 'Rawat Inap' : 'Rawat Jalan'}
                    </td>
                    <td className="px-5 py-3 text-slate-600">{item.dokter.nama}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {item.length_of_stay ? `${item.length_of_stay} hari` : '-'}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={item.tanggal_pulang ? 'selesai' : 'aktif'} />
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
          basePath="/rekam-medis"
          params={{ status, pasien_id: pasienId }}
        />
      </Panel>

      <Dialog
        open={open}
        title="Buka Kunjungan Baru"
        description="Kunjungan baru akan tercatat pada rekam medis pasien."
        onClose={() => setOpen(false)}
        width="max-w-2xl"
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="button" onClick={save} disabled={saving}>
              {saving ? 'Menyimpan...' : 'Buka Kunjungan'}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="relative sm:col-span-2">
            <Label htmlFor="patient-search" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Pasien <span className="text-[#B54245]">*</span>
            </Label>
            {patient ? (
              <div className="flex items-center justify-between rounded-md border border-[#CFE3D6] bg-[#F4FAF6] px-3 py-2.5">
                <div>
                  <p className="text-sm font-semibold text-[#1F2937]">{patient.nama}</p>
                  <p className="font-mono text-[11px] text-slate-500">{patient.nik}</p>
                </div>
                <button
                  type="button"
                  className="text-xs font-semibold text-primary hover:underline"
                  onClick={() => setPatient(null)}
                >
                  Ganti
                </button>
              </div>
            ) : (
              <>
                <Input
                  id="patient-search"
                  value={patientQuery}
                  placeholder="Ketik minimal 2 karakter nama atau NIK..."
                  onChange={(event) => setPatientQuery(event.target.value)}
                />
                {patientOptions.length > 0 ? (
                  <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-[#E5E2DB] bg-white shadow-lg">
                    {patientOptions.map((option) => (
                      <li key={option.id_pasien}>
                        <button
                          type="button"
                          className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-[#F7F6F3]"
                          onClick={() => {
                            setPatient(option)
                            setPatientOptions([])
                          }}
                        >
                          <span className="font-medium text-[#1F2937]">{option.nama}</span>
                          <span className="font-mono text-[11px] text-slate-500">{option.nik}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </>
            )}
          </div>

          <div>
            <Label htmlFor="id_dokter" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Dokter DPJP <span className="text-[#B54245]">*</span>
            </Label>
            <Select
              id="id_dokter"
              value={form.id_dokter}
              onChange={(event) => setForm({ ...form, id_dokter: event.target.value })}
            >
              {doctors.map((doctor) => (
                <option key={doctor.id_user} value={doctor.id_user}>
                  {doctor.nama}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Label htmlFor="jenis_perawatan" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Jenis Perawatan <span className="text-[#B54245]">*</span>
            </Label>
            <Select
              id="jenis_perawatan"
              value={form.jenis_perawatan}
              onChange={(event) => setForm({ ...form, jenis_perawatan: event.target.value })}
            >
              <option value="rawat_jalan">Rawat Jalan</option>
              <option value="rawat_inap">Rawat Inap</option>
            </Select>
          </div>

          <div>
            <Label htmlFor="tanggal_kunjungan" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Tanggal Kunjungan <span className="text-[#B54245]">*</span>
            </Label>
            <Input
              id="tanggal_kunjungan"
              type="date"
              value={form.tanggal_kunjungan}
              onChange={(event) => setForm({ ...form, tanggal_kunjungan: event.target.value })}
            />
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="keluhan" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Keluhan Utama <span className="text-[#B54245]">*</span>
            </Label>
            <Textarea
              id="keluhan"
              rows={3}
              value={form.keluhan}
              onChange={(event) => setForm({ ...form, keluhan: event.target.value })}
            />
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="catatan" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Catatan Tambahan
            </Label>
            <Textarea
              id="catatan"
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
