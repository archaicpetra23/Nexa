import {
  ChartLine,
  CreditCard,
  Database,
  FileText,
  LayoutDashboard,
  Shield,
  Users,
  Wallet,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { PAGE_ROLE_ACCESS } from '@/lib/constants'
import type { UserRole } from '@/types'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  roles: readonly UserRole[]
}

function rolesFor(path: string): readonly UserRole[] {
  return PAGE_ROLE_ACCESS[path] ?? []
}

export const MAIN_NAV: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: rolesFor('/dashboard') },
  { href: '/pasien', label: 'Data Pasien', icon: Users, roles: rolesFor('/pasien') },
  { href: '/rekam-medis', label: 'Rekam Medis', icon: FileText, roles: rolesFor('/rekam-medis') },
  { href: '/klaim', label: 'Klaim Casemix', icon: CreditCard, roles: rolesFor('/klaim') },
  { href: '/keuangan', label: 'Keuangan', icon: Wallet, roles: rolesFor('/keuangan') },
  { href: '/laporan', label: 'Laporan & Analitik', icon: ChartLine, roles: rolesFor('/laporan') },
  { href: '/master', label: 'Master Medis', icon: Database, roles: rolesFor('/master') },
]

export const ADMIN_NAV: NavItem = {
  href: '/admin',
  label: 'Admin Panel',
  icon: Shield,
  roles: rolesFor('/admin'),
}
