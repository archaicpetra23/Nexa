'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Building2, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Panel, PanelHead } from '@/components/layout/PageChrome'
import { apiFetch } from '@/lib/apiClient'

interface UnitRow {
  id_unit: number
  nama_unit: string
}

interface RoleRow {
  id_role: number
  nama_role: string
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

export function UnitManager({ units }: { units: UnitRow[] }) {
  const router = useRouter()
  const [modal, setModal] = useState<'create' | 'edit' | 'delete' | null>(null)
  const [target, setTarget] = useState<UnitRow | null>(null)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    setBusy(true)
    setError('')
    try {
      if (modal === 'create') {
        await apiFetch('/api/v1/admin/units', {
          method: 'POST',
          body: JSON.stringify({ nama_unit: name }),
        })
      } else if (modal === 'edit' && target) {
        await apiFetch(`/api/v1/admin/units/${target.id_unit}`, {
          method: 'PUT',
          body: JSON.stringify({ nama_unit: name }),
        })
      }
      setModal(null)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan unit')
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!target) return
    setBusy(true)
    setError('')
    try {
      await apiFetch(`/api/v1/admin/units/${target.id_unit}`, { method: 'DELETE' })
      setModal(null)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus unit')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Panel>
        <PanelHead
          title="Unit Kerja"
          description="Unit organisasi tempat pengguna ditugaskan."
          action={
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setName('')
                setError('')
                setModal('create')
              }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Tambah Unit
            </Button>
          }
        />
        <ul className="divide-y divide-[#E5E2DB] border-t border-[#E5E2DB]">
          {units.map((unit) => (
            <li key={unit.id_unit} className="flex items-center gap-3 px-5 py-3">
              <span className="grid h-8 w-8 place-items-center rounded-md bg-[#EDF1F4] text-primary">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="flex-1 text-[13px] font-medium text-[#1F2937]">{unit.nama_unit}</span>
              <button
                type="button"
                onClick={() => {
                  setTarget(unit)
                  setName(unit.nama_unit)
                  setError('')
                  setModal('edit')
                }}
                className="text-xs font-medium text-primary hover:underline"
              >
                Ubah
              </button>
              <button
                type="button"
                onClick={() => {
                  setTarget(unit)
                  setError('')
                  setModal('delete')
                }}
                className="grid h-8 w-8 place-items-center rounded-md text-slate-400 hover:bg-[#FDF2F2] hover:text-[#B54245]"
                aria-label={`Hapus unit ${unit.nama_unit}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      </Panel>

      <Dialog
        open={modal === 'create' || modal === 'edit'}
        title={modal === 'create' ? 'Tambah Unit' : 'Ubah Unit'}
        onClose={() => setModal(null)}
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setModal(null)}>
              Batal
            </Button>
            <Button type="button" onClick={save} disabled={busy || name.trim().length === 0}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </>
        }
      >
        <Label htmlFor="unit-name" className="mb-1.5 block text-[13px] font-medium text-slate-700">
          Nama Unit <span className="text-[#B54245]">*</span>
        </Label>
        <Input id="unit-name" value={name} onChange={(event) => setName(event.target.value)} />
        {error ? (
          <p className="mt-3 rounded-md border border-[#F0CFD0] bg-[#FDF2F2] px-3 py-2 text-sm text-[#B54245]">
            {error}
          </p>
        ) : null}
      </Dialog>

      <Dialog
        open={modal === 'delete'}
        title="Hapus Unit"
        onClose={() => setModal(null)}
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setModal(null)}>
              Batal
            </Button>
            <Button
              type="button"
              onClick={remove}
              disabled={busy}
              className="bg-[#B54245] hover:bg-[#9B373A]"
            >
              {busy ? 'Memproses...' : 'Hapus'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Unit <strong>{target?.nama_unit}</strong> hanya dapat dihapus jika tidak lagi digunakan
          oleh pengguna aktif.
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

export function RoleManager({ roles }: { roles: RoleRow[] }) {
  const router = useRouter()
  const [modal, setModal] = useState<'create' | 'delete' | null>(null)
  const [target, setTarget] = useState<RoleRow | null>(null)
  const [name, setName] = useState('admin_ti')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    setBusy(true)
    setError('')
    try {
      await apiFetch('/api/v1/admin/roles', {
        method: 'POST',
        body: JSON.stringify({ nama_role: name }),
      })
      setModal(null)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan role')
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!target) return
    setBusy(true)
    setError('')
    try {
      await apiFetch(`/api/v1/admin/roles/${target.id_role}`, { method: 'DELETE' })
      setModal(null)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus role')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Panel>
        <PanelHead
          title="Role & Hak Akses"
          description="Tujuh role inti sistem dengan kewenangan terpisah."
          action={
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setError('')
                setModal('create')
              }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Tambah Role
            </Button>
          }
        />
        <ul className="divide-y divide-[#E5E2DB] border-t border-[#E5E2DB]">
          {roles.map((role) => (
            <li key={role.id_role} className="flex items-center gap-3 px-5 py-3">
              <span className="grid h-8 w-8 place-items-center rounded-md bg-[#EDF1F4] text-primary">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="flex-1">
                <p className="text-[13px] font-medium text-[#1F2937]">
                  {ROLE_LABELS[role.nama_role] ?? role.nama_role}
                </p>
                <p className="font-mono text-[11px] text-slate-400">{role.nama_role}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTarget(role)
                  setError('')
                  setModal('delete')
                }}
                className="grid h-8 w-8 place-items-center rounded-md text-slate-400 hover:bg-[#FDF2F2] hover:text-[#B54245]"
                aria-label={`Hapus role ${role.nama_role}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      </Panel>

      <Dialog
        open={modal === 'create'}
        title="Tambah Role"
        onClose={() => setModal(null)}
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
        <Label htmlFor="role-name" className="mb-1.5 block text-[13px] font-medium text-slate-700">
          Nama Role <span className="text-[#B54245]">*</span>
        </Label>
        <select
          id="role-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="h-10 w-full rounded-md border border-[#E5E2DB] bg-white px-3 text-sm"
        >
          {Object.keys(ROLE_LABELS).map((role) => (
            <option key={role} value={role}>
              {ROLE_LABELS[role]}
            </option>
          ))}
        </select>
        {error ? (
          <p className="mt-3 rounded-md border border-[#F0CFD0] bg-[#FDF2F2] px-3 py-2 text-sm text-[#B54245]">
            {error}
          </p>
        ) : null}
      </Dialog>

      <Dialog
        open={modal === 'delete'}
        title="Hapus Role"
        onClose={() => setModal(null)}
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setModal(null)}>
              Batal
            </Button>
            <Button
              type="button"
              onClick={remove}
              disabled={busy}
              className="bg-[#B54245] hover:bg-[#9B373A]"
            >
              {busy ? 'Memproses...' : 'Hapus'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Role <strong>{ROLE_LABELS[target?.nama_role ?? ''] ?? target?.nama_role}</strong> tidak
          dapat dihapus jika masih digunakan pengguna aktif atau merupakan role Administrator TI.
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
