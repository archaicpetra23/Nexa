'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Pencil, Plus, Search, Trash2, UserRound } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Panel, PanelHead } from '@/components/layout/PageChrome'
import { Pagination } from '@/components/layout/Pagination'
import { apiFetch } from '@/lib/apiClient'
import {
  ageFromBirthDate,
  formatDate,
  jenisKelaminLabel,
  patientCode,
} from '@/lib/format'

export interface PasienItem {
  id_pasien: number
  nik: string
  no_bpjs: string | null
  nama: string
  tanggal_lahir: string
  jenis_kelamin: string
  alamat: string
  no_hp: string | null
}

interface FormState {
  nik: string
  nama: string
  tanggal_lahir: string
  jenis_kelamin: string
  no_bpjs: string
  no_hp: string
  alamat: string
}

const EMPTY_FORM: FormState = {
  nik: '',
  nama: '',
  tanggal_lahir: '',
  jenis_kelamin: 'L',
  no_bpjs: '',
  no_hp: '',
  alamat: '',
}

function toForm(item: PasienItem): FormState {
  return {
    nik: item.nik,
    nama: item.nama,
    tanggal_lahir: item.tanggal_lahir,
    jenis_kelamin: item.jenis_kelamin,
    no_bpjs: item.no_bpjs ?? '',
    no_hp: item.no_hp ?? '',
    alamat: item.alamat,
  }
}

export function PasienTable({
  items,
  total,
  page,
  limit,
  search,
  canManage,
  canDelete,
}: {
  items: PasienItem[]
  total: number
  page: number
  limit: number
  search: string
  canManage: boolean
  canDelete: boolean
}) {
  const router = useRouter()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<PasienItem | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<PasienItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setError('')
    setModalOpen(true)
  }

  function openEdit(item: PasienItem) {
    setEditing(item)
    setForm(toForm(item))
    setError('')
    setModalOpen(true)
  }

  async function save() {
    setSaving(true)
    setError('')
    try {
      const payload = {
        nik: form.nik,
        nama: form.nama,
        tanggal_lahir: form.tanggal_lahir,
        jenis_kelamin: form.jenis_kelamin,
        no_bpjs: form.no_bpjs || undefined,
        no_hp: form.no_hp || undefined,
        alamat: form.alamat,
      }
      if (editing) {
        await apiFetch(`/api/v1/pasien/${editing.id_pasien}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
      } else {
        await apiFetch('/api/v1/pasien', { method: 'POST', body: JSON.stringify(payload) })
      }
      setModalOpen(false)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data pasien')
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    setError('')
    try {
      await apiFetch(`/api/v1/pasien/${deleteTarget.id_pasien}`, { method: 'DELETE' })
      setDeleteTarget(null)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengarsipkan pasien')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <form method="get" className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <Input
            name="search"
            defaultValue={search}
            placeholder="Cari nama, NIK, atau nomor BPJS..."
            className="pl-9"
            aria-label="Cari pasien"
          />
        </div>
        <Button type="submit" variant="outline">
          Cari
        </Button>
        {canManage ? (
          <Button type="button" onClick={openCreate} className="sm:ml-auto">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Pasien
          </Button>
        ) : null}
      </form>

      {error && !modalOpen && !deleteTarget ? (
        <p className="mb-3 rounded-md border border-[#F0CFD0] bg-[#FDF2F2] px-3 py-2 text-sm text-[#B54245]">
          {error}
        </p>
      ) : null}

      <Panel>
        <PanelHead
          title="Daftar Pasien Aktif"
          description="Data identitas pasien terdaftar pada sistem casemix"
          action={
            <span className="rounded-full bg-[#EDF1F4] px-3 py-1 text-xs font-semibold text-primary">
              {total} pasien
            </span>
          }
        />
        <div className="overflow-x-auto border-t border-[#E5E2DB]">
          <table className="w-full min-w-[900px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[#FAF9F7] text-[11px] uppercase tracking-wide text-[#6B7280]">
                <th scope="col" className="px-5 py-3 font-medium">NIK</th>
                <th scope="col" className="px-5 py-3 font-medium">Nama Pasien</th>
                <th scope="col" className="px-5 py-3 font-medium">Tgl. Lahir</th>
                <th scope="col" className="px-5 py-3 font-medium">Jenis Kelamin</th>
                <th scope="col" className="px-5 py-3 font-medium">No. BPJS</th>
                <th scope="col" className="px-5 py-3 font-medium">Alamat</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-[#6B7280]">
                    <UserRound className="mx-auto mb-2 h-6 w-6 text-slate-300" aria-hidden="true" />
                    Tidak ada pasien yang cocok dengan pencarian.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id_pasien} className="border-t border-[#E5E2DB] hover:bg-[#FCFBF9]">
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-slate-600">
                      {item.nik}
                    </td>
                    <td className="px-5 py-3">
                      <Link
                        href={`/pasien/${item.id_pasien}`}
                        className="font-medium text-[#1F2937] hover:text-primary hover:underline"
                      >
                        {item.nama}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {patientCode(item.id_pasien)} &middot; {ageFromBirthDate(item.tanggal_lahir)} tahun
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {formatDate(item.tanggal_lahir)}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {jenisKelaminLabel(item.jenis_kelamin)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-slate-600">
                      {item.no_bpjs || '-'}
                    </td>
                    <td className="max-w-[260px] truncate px-5 py-3 text-slate-600" title={item.alamat}>
                      {item.alamat}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        {canManage ? (
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="grid h-8 w-8 place-items-center rounded-md text-slate-500 hover:bg-[#EDF1F4] hover:text-primary"
                            aria-label={`Edit ${item.nama}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        ) : null}
                        {canDelete ? (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="grid h-8 w-8 place-items-center rounded-md text-slate-500 hover:bg-[#FDF2F2] hover:text-[#B54245]"
                            aria-label={`Arsipkan ${item.nama}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        ) : null}
                        {!canManage && !canDelete ? (
                          <Link
                            href={`/pasien/${item.id_pasien}`}
                            className="text-xs font-medium text-primary hover:underline"
                          >
                            Detail
                          </Link>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} limit={limit} total={total} basePath="/pasien" params={{ search }} />
      </Panel>

      <Dialog
        open={modalOpen}
        title={editing ? 'Edit Pasien' : 'Tambah Pasien'}
        description="Identitas pasien digunakan untuk rekam medis dan klaim BPJS."
        onClose={() => setModalOpen(false)}
        width="max-w-2xl"
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="button" onClick={save} disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="NIK" htmlFor="nik" required>
            <Input
              id="nik"
              value={form.nik}
              maxLength={16}
              inputMode="numeric"
              disabled={Boolean(editing)}
              onChange={(event) => setForm({ ...form, nik: event.target.value })}
            />
          </Field>
          <Field label="Nama Lengkap" htmlFor="nama" required>
            <Input
              id="nama"
              value={form.nama}
              onChange={(event) => setForm({ ...form, nama: event.target.value })}
            />
          </Field>
          <Field label="Tanggal Lahir" htmlFor="tanggal_lahir" required>
            <Input
              id="tanggal_lahir"
              type="date"
              value={form.tanggal_lahir}
              onChange={(event) => setForm({ ...form, tanggal_lahir: event.target.value })}
            />
          </Field>
          <Field label="Jenis Kelamin" htmlFor="jenis_kelamin" required>
            <Select
              id="jenis_kelamin"
              value={form.jenis_kelamin}
              onChange={(event) => setForm({ ...form, jenis_kelamin: event.target.value })}
            >
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </Select>
          </Field>
          <Field label="No. BPJS" htmlFor="no_bpjs">
            <Input
              id="no_bpjs"
              value={form.no_bpjs}
              maxLength={13}
              inputMode="numeric"
              onChange={(event) => setForm({ ...form, no_bpjs: event.target.value })}
            />
          </Field>
          <Field label="No. HP" htmlFor="no_hp">
            <Input
              id="no_hp"
              value={form.no_hp}
              onChange={(event) => setForm({ ...form, no_hp: event.target.value })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Alamat" htmlFor="alamat" required>
              <Textarea
                id="alamat"
                rows={3}
                value={form.alamat}
                onChange={(event) => setForm({ ...form, alamat: event.target.value })}
              />
            </Field>
          </div>
        </div>
        {error ? (
          <p className="mt-4 rounded-md border border-[#F0CFD0] bg-[#FDF2F2] px-3 py-2 text-sm text-[#B54245]">
            {error}
          </p>
        ) : null}
      </Dialog>

      <Dialog
        open={Boolean(deleteTarget)}
        title="Arsipkan pasien"
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button
              type="button"
              onClick={confirmDelete}
              disabled={deleting}
              className="bg-[#B54245] hover:bg-[#9B373A]"
            >
              {deleting ? 'Memproses...' : 'Arsipkan'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Data pasien <strong>{deleteTarget?.nama}</strong> akan diarsipkan (soft delete) dan tidak
          lagi muncul pada daftar aktif. Riwayat rekam medis dan klaim tetap tersimpan.
        </p>
        {error ? (
          <p className="mt-3 rounded-md border border-[#F0CFD0] bg-[#FDF2F2] px-3 py-2 text-sm text-[#B54245]">
            {error}
          </p>
        ) : null}
      </Dialog>
    </>
  )
}

function Field({
  label,
  htmlFor,
  required,
  children,
}: {
  label: string
  htmlFor: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div>
      <Label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-medium text-slate-700">
        {label}
        {required ? <span className="ml-0.5 text-[#B54245]">*</span> : null}
      </Label>
      {children}
    </div>
  )
}
