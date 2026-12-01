'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { KeyRound, Pencil, Plus, Search, UserX } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Panel, PanelHead } from '@/components/layout/PageChrome'
import { Pagination } from '@/components/layout/Pagination'
import { apiFetch } from '@/lib/apiClient'
import { formatDate } from '@/lib/format'

export interface AdminUserRow {
  id_user: number
  nama: string
  username: string
  profesi: string
  role: string
  unit: string
  spesialisasi: string | null
  no_str: string | null
  id_role: number
  id_unit: number
  created_at: string
}

interface RoleOption {
  id_role: number
  nama_role: string
}

interface UnitOption {
  id_unit: number
  nama_unit: string
}

const ROLE_LABELS: Record<string, string> = {
  admin_ti: 'Administrator TI',
  petugas_rm: 'Petugas Rekam Medis',
  dokter_dpjp: 'Dokter DPJP',
  perawat: 'Perawat',
  petugas_casemix: 'Petugas Casemix',
  keuangan: 'Staf Keuangan',
  manajemen: 'Manajemen',
}

const EMPTY_FORM = {
  nama: '',
  username: '',
  password: '',
  profesi: '',
  spesialisasi: '',
  no_str: '',
  id_role: '',
  id_unit: '',
}

export function UserManager({
  items,
  total,
  page,
  limit,
  search,
  roleFilter,
  roles,
  units,
}: {
  items: AdminUserRow[]
  total: number
  page: number
  limit: number
  search: string
  roleFilter: string
  roles: RoleOption[]
  units: UnitOption[]
}) {
  const router = useRouter()
  const [modal, setModal] = useState<'create' | 'edit' | 'reset' | 'delete' | null>(null)
  const [target, setTarget] = useState<AdminUserRow | null>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM, id_role: String(roles[0]?.id_role ?? ''), id_unit: String(units[0]?.id_unit ?? '') })
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function openCreate() {
    setForm({
      ...EMPTY_FORM,
      id_role: String(roles[0]?.id_role ?? ''),
      id_unit: String(units[0]?.id_unit ?? ''),
    })
    setTarget(null)
    setError('')
    setModal('create')
  }

  function openEdit(row: AdminUserRow) {
    setTarget(row)
    setForm({
      nama: row.nama,
      username: row.username,
      password: '',
      profesi: row.profesi,
      spesialisasi: row.spesialisasi ?? '',
      no_str: row.no_str ?? '',
      id_role: String(row.id_role),
      id_unit: String(row.id_unit),
    })
    setError('')
    setModal('edit')
  }

  async function save() {
    setBusy(true)
    setError('')
    try {
      if (modal === 'create') {
        await apiFetch('/api/v1/admin/users', {
          method: 'POST',
          body: JSON.stringify({
            nama: form.nama,
            username: form.username,
            password: form.password,
            profesi: form.profesi,
            spesialisasi: form.spesialisasi || null,
            no_str: form.no_str || null,
            id_role: Number(form.id_role),
            id_unit: Number(form.id_unit),
          }),
        })
      } else if (modal === 'edit' && target) {
        await apiFetch(`/api/v1/admin/users/${target.id_user}`, {
          method: 'PUT',
          body: JSON.stringify({
            nama: form.nama,
            profesi: form.profesi,
            spesialisasi: form.spesialisasi || null,
            no_str: form.no_str || null,
            id_role: Number(form.id_role),
            id_unit: Number(form.id_unit),
          }),
        })
      }
      setModal(null)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengguna')
    } finally {
      setBusy(false)
    }
  }

  async function resetPassword() {
    if (!target) return
    setBusy(true)
    setError('')
    try {
      await apiFetch(`/api/v1/admin/users/${target.id_user}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ password }),
      })
      setPassword('')
      setModal(null)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mereset password')
    } finally {
      setBusy(false)
    }
  }

  async function deactivate() {
    if (!target) return
    setBusy(true)
    setError('')
    try {
      await apiFetch(`/api/v1/admin/users/${target.id_user}`, { method: 'DELETE' })
      setModal(null)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menonaktifkan pengguna')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <form method="get" className="mb-4 flex flex-col gap-2 lg:flex-row lg:items-center">
        <input type="hidden" name="tab" value="users" />
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <Input
            name="search"
            defaultValue={search}
            placeholder="Cari nama, username, atau profesi..."
            className="pl-9"
            aria-label="Cari pengguna"
          />
        </div>
        <Select name="role" defaultValue={roleFilter} className="lg:w-[200px]" aria-label="Filter role">
          <option value="">Semua role</option>
          {roles.map((role) => (
            <option key={role.id_role} value={role.nama_role}>
              {ROLE_LABELS[role.nama_role] ?? role.nama_role}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="outline">
          Terapkan
        </Button>
        <Button type="button" onClick={openCreate} className="lg:ml-auto">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Pengguna
        </Button>
      </form>

      <Panel>
        <PanelHead
          title="Manajemen Pengguna"
          description="Kelola akun, role, dan unit kerja pengguna sistem."
          action={
            <span className="rounded-full bg-[#EDF1F4] px-3 py-1 text-xs font-semibold text-primary">
              {total} pengguna
            </span>
          }
        />
        <div className="overflow-x-auto border-t border-[#E5E2DB]">
          <table className="w-full min-w-[900px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[#FAF9F7] text-[11px] uppercase tracking-wide text-[#6B7280]">
                <th scope="col" className="px-5 py-3 font-medium">Nama</th>
                <th scope="col" className="px-5 py-3 font-medium">Username</th>
                <th scope="col" className="px-5 py-3 font-medium">Profesi</th>
                <th scope="col" className="px-5 py-3 font-medium">Role</th>
                <th scope="col" className="px-5 py-3 font-medium">Unit</th>
                <th scope="col" className="px-5 py-3 font-medium">Terdaftar</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-[#6B7280]">
                    Tidak ada pengguna pada filter ini.
                  </td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr key={row.id_user} className="border-t border-[#E5E2DB] hover:bg-[#FCFBF9]">
                    <td className="px-5 py-3">
                      <p className="font-medium text-[#1F2937]">{row.nama}</p>
                      {row.no_str ? (
                        <p className="mt-0.5 font-mono text-[11px] text-slate-400">STR {row.no_str}</p>
                      ) : null}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-600">{row.username}</td>
                    <td className="px-5 py-3 text-slate-600">
                      {row.profesi}
                      {row.spesialisasi ? (
                        <span className="block text-[11px] text-slate-400">{row.spesialisasi}</span>
                      ) : null}
                    </td>
                    <td className="px-5 py-3">
                      <span className="rounded-full bg-[#EDF1F4] px-2 py-0.5 text-[11px] font-semibold text-primary">
                        {ROLE_LABELS[row.role] ?? row.role}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{row.unit}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {formatDate(row.created_at)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(row)}
                          className="grid h-8 w-8 place-items-center rounded-md text-slate-500 hover:bg-[#EDF1F4] hover:text-primary"
                          aria-label={`Edit ${row.nama}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTarget(row)
                            setPassword('')
                            setError('')
                            setModal('reset')
                          }}
                          className="grid h-8 w-8 place-items-center rounded-md text-slate-500 hover:bg-[#FBF3E5] hover:text-[#B7791F]"
                          aria-label={`Reset password ${row.nama}`}
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTarget(row)
                            setError('')
                            setModal('delete')
                          }}
                          className="grid h-8 w-8 place-items-center rounded-md text-slate-500 hover:bg-[#FDF2F2] hover:text-[#B54245]"
                          aria-label={`Nonaktifkan ${row.nama}`}
                        >
                          <UserX className="h-4 w-4" />
                        </button>
                      </div>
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
          basePath="/admin"
          params={{ tab: 'users', search, role: roleFilter }}
        />
      </Panel>

      <Dialog
        open={modal === 'create' || modal === 'edit'}
        title={modal === 'create' ? 'Tambah Pengguna' : 'Edit Pengguna'}
        description="Password disimpan sebagai hash bcrypt dan tidak pernah ditampilkan kembali."
        onClose={() => setModal(null)}
        width="max-w-2xl"
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setModal(null)}>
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
            <Label htmlFor="u-nama" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Nama Lengkap <span className="text-[#B54245]">*</span>
            </Label>
            <Input
              id="u-nama"
              value={form.nama}
              onChange={(event) => setForm({ ...form, nama: event.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="u-username" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Username <span className="text-[#B54245]">*</span>
            </Label>
            <Input
              id="u-username"
              value={form.username}
              disabled={modal === 'edit'}
              onChange={(event) => setForm({ ...form, username: event.target.value })}
            />
          </div>
          {modal === 'create' ? (
            <div>
              <Label htmlFor="u-password" className="mb-1.5 block text-[13px] font-medium text-slate-700">
                Password Awal <span className="text-[#B54245]">*</span>
              </Label>
              <Input
                id="u-password"
                type="password"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
              />
            </div>
          ) : null}
          <div>
            <Label htmlFor="u-profesi" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Profesi <span className="text-[#B54245]">*</span>
            </Label>
            <Input
              id="u-profesi"
              value={form.profesi}
              onChange={(event) => setForm({ ...form, profesi: event.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="u-spesialisasi" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Spesialisasi
            </Label>
            <Input
              id="u-spesialisasi"
              value={form.spesialisasi}
              onChange={(event) => setForm({ ...form, spesialisasi: event.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="u-str" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              No. STR
            </Label>
            <Input
              id="u-str"
              value={form.no_str}
              onChange={(event) => setForm({ ...form, no_str: event.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="u-role" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Role <span className="text-[#B54245]">*</span>
            </Label>
            <Select
              id="u-role"
              value={form.id_role}
              onChange={(event) => setForm({ ...form, id_role: event.target.value })}
            >
              {roles.map((role) => (
                <option key={role.id_role} value={role.id_role}>
                  {ROLE_LABELS[role.nama_role] ?? role.nama_role}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="u-unit" className="mb-1.5 block text-[13px] font-medium text-slate-700">
              Unit Kerja <span className="text-[#B54245]">*</span>
            </Label>
            <Select
              id="u-unit"
              value={form.id_unit}
              onChange={(event) => setForm({ ...form, id_unit: event.target.value })}
            >
              {units.map((unit) => (
                <option key={unit.id_unit} value={unit.id_unit}>
                  {unit.nama_unit}
                </option>
              ))}
            </Select>
          </div>
        </div>
        {error ? (
          <p className="mt-4 rounded-md border border-[#F0CFD0] bg-[#FDF2F2] px-3 py-2 text-sm text-[#B54245]">
            {error}
          </p>
        ) : null}
      </Dialog>

      <Dialog
        open={modal === 'reset'}
        title="Reset Password"
        description={`Atur ulang password untuk ${target?.nama ?? ''}.`}
        onClose={() => setModal(null)}
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setModal(null)}>
              Batal
            </Button>
            <Button type="button" onClick={resetPassword} disabled={busy || password.length < 8}>
              {busy ? 'Memproses...' : 'Reset Password'}
            </Button>
          </>
        }
      >
        <Label htmlFor="reset-password" className="mb-1.5 block text-[13px] font-medium text-slate-700">
          Password Baru <span className="text-[#B54245]">*</span>
        </Label>
        <Input
          id="reset-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Minimal 8 karakter"
        />
        {error ? (
          <p className="mt-3 rounded-md border border-[#F0CFD0] bg-[#FDF2F2] px-3 py-2 text-sm text-[#B54245]">
            {error}
          </p>
        ) : null}
      </Dialog>

      <Dialog
        open={modal === 'delete'}
        title="Nonaktifkan Pengguna"
        onClose={() => setModal(null)}
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setModal(null)}>
              Batal
            </Button>
            <Button
              type="button"
              onClick={deactivate}
              disabled={busy}
              className="bg-[#B54245] hover:bg-[#9B373A]"
            >
              {busy ? 'Memproses...' : 'Nonaktifkan'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Akun <strong>{target?.nama}</strong> akan dinonaktifkan (soft delete). Riwayat aktivitas
          dan audit trail tetap tersimpan.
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
