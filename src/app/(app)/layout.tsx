import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { AppShell } from '@/components/layout/AppShell'

export const dynamic = 'force-dynamic'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const pendingClaims = await prisma.klaim.count({
    where: { deleted_at: null, status_klaim: 'pending' },
  })

  const todayLabel = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  return (
    <AppShell user={user} todayLabel={todayLabel} pendingClaims={pendingClaims}>
      {children}
    </AppShell>
  )
}
