import { redirect } from 'next/navigation'
import { Users } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageChrome'
import { getCurrentUser } from '@/lib/auth'
import { USER_ROLES } from '@/types'
import { pasienService } from '@/services/pasienService'
import { readPage, readParam } from '@/lib/searchParams'
import { PasienTable } from './PasienTable'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Data Pasien' }

export default async function PasienPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>
}) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const search = readParam(searchParams, 'search')
  const { page, limit } = readPage(searchParams)
  const data = await pasienService.list({ search, page, limit })

  return (
    <>
      <PageHeader
        title="Data Pasien"
        description="Kelola informasi pasien untuk keperluan rekam medis dan klaim BPJS."
        icon={Users}
        eyebrow="Data Master"
      />
      <PasienTable
        items={data.items}
        total={data.total}
        page={data.page}
        limit={data.limit}
        search={search}
        canManage={
          user.role === USER_ROLES.PETUGAS_RM || user.role === USER_ROLES.ADMIN_TI
        }
        canDelete={
          user.role === USER_ROLES.PETUGAS_RM || user.role === USER_ROLES.ADMIN_TI
        }
      />
    </>
  )
}
