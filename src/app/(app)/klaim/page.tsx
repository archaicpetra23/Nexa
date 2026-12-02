import { redirect } from 'next/navigation'
import { CreditCard } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageChrome'
import { getCurrentUser } from '@/lib/auth'
import { canReadClaim, canUpdateClaimStatus } from '@/lib/permissions'
import { readPage, readParam } from '@/lib/searchParams'
import { klaimService } from '@/services/klaimService'
import { ALL_KLAIM_STATUS, USER_ROLES } from '@/types'
import { KlaimTable } from './KlaimTable'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Klaim Casemix' }

export default async function KlaimPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>
}) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  if (!canReadClaim(user)) redirect('/dashboard')

  const statusParam = readParam(searchParams, 'status', 'all')
  const status = (ALL_KLAIM_STATUS as readonly string[]).includes(statusParam) ? statusParam : 'all'
  const tanggalMulai = readParam(searchParams, 'tanggal_mulai')
  const tanggalSelesai = readParam(searchParams, 'tanggal_selesai')
  const { page, limit } = readPage(searchParams)

  const data = await klaimService.list({
    status: status as 'all' | 'draft' | 'pending' | 'disetujui' | 'ditolak',
    tanggal_mulai: tanggalMulai,
    tanggal_selesai: tanggalSelesai,
    page,
    limit,
  })

  const exportRoles: readonly string[] = [
    USER_ROLES.ADMIN_TI,
    USER_ROLES.PETUGAS_CASEMIX,
    USER_ROLES.KEUANGAN,
    USER_ROLES.MANAJEMEN,
  ]
  const canExport = exportRoles.includes(user.role)

  return (
    <>
      <PageHeader
        title="Klaim Casemix"
        description="Kelola berkas klaim INA-CBGs dari pembentukan hingga verifikasi BPJS."
        icon={CreditCard}
        eyebrow="Casemix & Klaim"
      />
      <KlaimTable
        items={data.items}
        total={data.total}
        page={data.page}
        limit={data.limit}
        status={status}
        tanggalMulai={tanggalMulai}
        tanggalSelesai={tanggalSelesai}
        canExport={canExport}
        canUpdateStatus={canUpdateClaimStatus(user)}
      />
    </>
  )
}
