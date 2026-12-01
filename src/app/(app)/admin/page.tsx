import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Activity, Building2, ShieldCheck, Users } from 'lucide-react'
import { PageHeader, Panel, PanelHead } from '@/components/layout/PageChrome'
import { Pagination } from '@/components/layout/Pagination'
import { getCurrentUser } from '@/lib/auth'
import { adminService } from '@/services/adminService'
import { readPage, readParam } from '@/lib/searchParams'
import { USER_ROLES } from '@/types'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { UserManager } from './UserManager'
import { RoleManager, UnitManager } from './ReferenceManager'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Admin Panel' }

const TABS = [
  { key: 'users', label: 'Pengguna', icon: Users },
  { key: 'units', label: 'Unit Kerja', icon: Building2 },
  { key: 'roles', label: 'Role', icon: ShieldCheck },
  { key: 'audit', label: 'Audit Trail', icon: Activity },
] as const

const ACTIVITY_LABELS: Record<string, string> = {
  INSERT: 'Membuat',
  UPDATE: 'Memperbarui',
  DELETE: 'Menghapus',
  LOGIN: 'Login',
  LOGOUT: 'Logout',
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>
}) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  if (user.role !== USER_ROLES.ADMIN_TI) redirect('/dashboard')

  const tabParam = readParam(searchParams, 'tab', 'users')
  const tab = TABS.some((item) => item.key === tabParam) ? tabParam : 'users'

  const [roles, units] = await Promise.all([
    adminService.listRoles(user),
    adminService.listUnits(user),
  ])

  return (
    <>
      <PageHeader
        title="Admin Panel"
        description="Kelola pengguna, unit kerja, role, dan audit trail sistem."
        icon={ShieldCheck}
        eyebrow="Administrasi Sistem"
      />

      <div className="mb-4 flex flex-wrap gap-1 rounded-md border border-[#E5E2DB] bg-white p-1">
        {TABS.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.key}
              href={`/admin?tab=${item.key}`}
              className={cn(
                'inline-flex items-center gap-1.5 rounded px-3 py-2 text-[13px] font-medium transition-colors',
                tab === item.key
                  ? 'bg-primary text-white'
                  : 'text-slate-600 hover:bg-[#F1F2F1] hover:text-slate-800',
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {item.label}
            </Link>
          )
        })}
      </div>

      {tab === 'users' ? <UsersTab user={user} searchParams={searchParams} roles={roles} units={units} /> : null}
      {tab === 'units' ? <UnitManager units={units} /> : null}
      {tab === 'roles' ? <RoleManager roles={roles} /> : null}
      {tab === 'audit' ? <AuditTab user={user} searchParams={searchParams} /> : null}
    </>
  )
}

async function UsersTab({
  user,
  searchParams,
  roles,
  units,
}: {
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>
  searchParams: Record<string, string | string[] | undefined>
  roles: Array<{ id_role: number; nama_role: string }>
  units: Array<{ id_unit: number; nama_unit: string }>
}) {
  const search = readParam(searchParams, 'search')
  const roleFilter = readParam(searchParams, 'role')
  const { page, limit } = readPage(searchParams)
  const data = await adminService.listUsers(user, { search, role: roleFilter, page, limit })

  return (
    <UserManager
      items={data.items}
      total={data.total}
      page={data.page}
      limit={data.limit}
      search={search}
      roleFilter={roleFilter}
      roles={roles}
      units={units}
    />
  )
}

async function AuditTab({
  user,
  searchParams,
}: {
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>
  searchParams: Record<string, string | string[] | undefined>
}) {
  const { page, limit } = readPage(searchParams, 20)
  const data = await adminService.listAuditLogs(user, page, limit)

  return (
    <Panel>
      <PanelHead
        title="Audit Trail"
        description="Seluruh aktivitas data penting tercatat otomatis."
        action={
          <span className="rounded-full bg-[#EDF1F4] px-3 py-1 text-xs font-semibold text-primary">
            {data.total} entri
          </span>
        }
      />
      <div className="overflow-x-auto border-t border-[#E5E2DB]">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[#FAF9F7] text-[11px] uppercase tracking-wide text-[#6B7280]">
              <th scope="col" className="px-5 py-3 font-medium">Waktu</th>
              <th scope="col" className="px-5 py-3 font-medium">Pengguna</th>
              <th scope="col" className="px-5 py-3 font-medium">Tabel</th>
              <th scope="col" className="px-5 py-3 font-medium">Aktivitas</th>
              <th scope="col" className="px-5 py-3 font-medium">ID Data</th>
            </tr>
          </thead>
          <tbody>
            {data.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-[#6B7280]">
                  Belum ada aktivitas tercatat.
                </td>
              </tr>
            ) : (
              data.items.map((row) => (
                <tr key={row.id_log} className="border-t border-[#E5E2DB] hover:bg-[#FCFBF9]">
                  <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                    {formatDateTime(row.waktu)}
                  </td>
                  <td className="px-5 py-3">
                    {row.user ? (
                      <>
                        <p className="font-medium text-[#1F2937]">{row.user.nama}</p>
                        <p className="font-mono text-[11px] text-slate-400">{row.user.username}</p>
                      </>
                    ) : (
                      <span className="text-slate-400">Sistem</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <span className="rounded bg-[#EFEFEC] px-2 py-1 font-mono text-[11px] font-medium">
                      {row.tabel_terdampak}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                        row.aktivitas === 'DELETE'
                          ? 'bg-[#F9EAEB] text-[#B54245]'
                          : row.aktivitas === 'INSERT'
                            ? 'bg-[#EAF4EE] text-[#2F7A4F]'
                            : 'bg-[#EDF1F4] text-primary',
                      )}
                    >
                      {ACTIVITY_LABELS[row.aktivitas] ?? row.aktivitas}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-500">{row.data_id}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination page={page} limit={limit} total={data.total} basePath="/admin" params={{ tab: 'audit' }} />
    </Panel>
  )
}
