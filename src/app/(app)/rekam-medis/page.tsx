import { redirect } from 'next/navigation'
import { FileText } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageChrome'
import { getCurrentUser } from '@/lib/auth'
import { readPage, readParam } from '@/lib/searchParams'
import { rekamMedisService } from '@/services/rekamMedisService'
import { USER_ROLES } from '@/types'
import { RekamMedisTable } from './RekamMedisTable'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Rekam Medis' }

export default async function RekamMedisPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>
}) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const statusParam = readParam(searchParams, 'status', 'all')
  const status = ['all', 'aktif', 'selesai'].includes(statusParam) ? statusParam : 'all'
  const pasienId = readParam(searchParams, 'pasien_id')
  const pasienIdNumber = Number(pasienId)
  const { page, limit } = readPage(searchParams)

  const [data, doctors] = await Promise.all([
    rekamMedisService.list({
      pasien_id: Number.isInteger(pasienIdNumber) && pasienIdNumber > 0 ? pasienIdNumber : undefined,
      status: status as 'all' | 'aktif' | 'selesai',
      page,
      limit,
    }),
    rekamMedisService.listDoctors(),
  ])

  return (
    <>
      <PageHeader
        title="Rekam Medis"
        description="Kelola kunjungan, diagnosis, tindakan, dan kesiapan berkas klaim pasien."
        icon={FileText}
        eyebrow="Pelayanan Klinis"
      />
      <RekamMedisTable
        items={data.items}
        total={data.total}
        page={data.page}
        limit={data.limit}
        status={status}
        pasienId={pasienId}
        doctors={doctors}
        canCreate={
          user.role === USER_ROLES.PETUGAS_RM || user.role === USER_ROLES.ADMIN_TI
        }
      />
    </>
  )
}
