'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  CalendarDays,
  ChevronRight,
  Lock,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { apiFetch } from '@/lib/apiClient'
import type { AuthUser } from '@/types/auth'
import { ADMIN_NAV, MAIN_NAV, type NavItem } from './navigation'

const ROLE_LABELS: Record<string, string> = {
  admin_ti: 'Administrator TI',
  petugas_rm: 'Petugas Rekam Medis',
  dokter_dpjp: 'Dokter DPJP',
  perawat: 'Perawat',
  petugas_casemix: 'Petugas Casemix',
  keuangan: 'Staf Keuangan',
  manajemen: 'Manajemen',
}

function initials(name: string) {
  const parts = name
    .replace(/^(dr\.|Ns\.|drg\.)\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || 'NX'
}

function roleLabel(role: string) {
  return ROLE_LABELS[role] ?? role
}

function NavLink({
  item,
  active,
  onNavigate,
  badge,
}: {
  item: NavItem
  active: boolean
  onNavigate: () => void
  badge?: number
}) {
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex min-h-[42px] w-full items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium transition-colors',
        active
          ? 'bg-primary-dark font-semibold text-white'
          : 'text-white/75 hover:bg-primary-hover hover:text-white',
      )}
    >
      <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
      <span>{item.label}</span>
      {badge ? (
        <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-primary-dark">
          {badge}
        </span>
      ) : null}
    </Link>
  )
}

export function AppShell({
  user,
  todayLabel,
  pendingClaims,
  children,
}: {
  user: AuthUser
  todayLabel: string
  pendingClaims: number
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const navItems = MAIN_NAV.filter((item) => item.roles.includes(user.role))
  const showAdmin = ADMIN_NAV.roles.includes(user.role)
  const sectionTitle =
    [...navItems, ...(showAdmin ? [ADMIN_NAV] : [])].find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
    )?.label ?? 'Dashboard'

  async function logout() {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await apiFetch<null>('/api/v1/auth/logout', { method: 'POST' })
    } catch {
      // Clear the session client-side even if the audit call fails.
    }
    router.replace('/login')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-[#F7F6F3] text-[#1F2937]">
      {menuOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden"
          aria-label="Tutup menu"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-[224px] flex-col border-r border-[#0F2740] bg-[#1C3D5A] transition-transform duration-150 lg:translate-x-0',
          menuOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-20 items-center justify-between px-6">
          <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="flex items-center gap-3">
            <span className="grid h-[34px] w-[34px] place-items-center rounded-md bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/nexa-logo.svg" alt="" width={26} height={26} />
            </span>
            <span className="text-xl font-semibold tracking-[-0.02em] text-white">Nexa</span>
          </Link>
          <button
            type="button"
            className="grid h-8 w-8 place-items-center rounded-md text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Tutup menu"
            onClick={() => setMenuOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pt-4">
          <p className="px-[13px] text-[11px] font-semibold uppercase tracking-[0.06em] text-white/55">
            Menu Utama
          </p>
          <div className="mt-2 space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                active={pathname === item.href || pathname.startsWith(`${item.href}/`)}
                onNavigate={() => setMenuOpen(false)}
                badge={item.href === '/klaim' && pendingClaims > 0 ? pendingClaims : undefined}
              />
            ))}
          </div>

          {showAdmin ? (
            <>
              <p className="mt-8 px-[13px] text-[11px] font-semibold uppercase tracking-[0.06em] text-white/55">
                Sistem
              </p>
              <div className="mt-2 space-y-1">
                <NavLink
                  item={ADMIN_NAV}
                  active={pathname === ADMIN_NAV.href || pathname.startsWith(`${ADMIN_NAV.href}/`)}
                  onNavigate={() => setMenuOpen(false)}
                />
              </div>
            </>
          ) : null}
        </nav>

        <div className="mx-3 mb-3 flex gap-2.5 rounded-md border border-white/20 p-3 text-white/80">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <strong className="block text-xs font-semibold text-white">Akses terlindungi</strong>
            <span className="mt-0.5 block text-[10px]">Sesi terenkripsi &amp; tercatat</span>
          </div>
        </div>

        <div className="mx-3 mb-4 border-t border-white/20 pt-4">
          <div className="flex items-center gap-3 px-2">
            <div className="grid h-[37px] w-[37px] shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 text-[11px] font-semibold text-white">
              {initials(user.nama)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user.nama}</p>
              <p className="truncate text-xs text-white/60">{roleLabel(user.role)}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              disabled={loggingOut}
              className="grid h-8 w-8 place-items-center rounded-md text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-50"
              aria-label="Keluar dari akun"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[224px]">
        <header className="sticky top-0 z-20 flex min-h-[66px] items-center gap-3 border-b border-[#E5E2DB] bg-white px-4 sm:px-6">
          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded-md text-slate-600 hover:bg-[#F7F6F3] lg:hidden"
            aria-label="Buka menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2 text-[13px] text-[#6B7280]">
            <span className="hidden sm:inline">Nexa</span>
            <ChevronRight className="hidden h-3.5 w-3.5 text-slate-400 sm:inline" aria-hidden="true" />
            <strong className="font-medium text-[#1F2937]">{sectionTitle}</strong>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden items-center gap-1.5 text-xs text-[#6B7280] md:flex">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {todayLabel}
            </span>
            <span className="hidden h-7 w-px bg-slate-200 sm:block" />
            <div className="hidden items-center gap-3 sm:flex">
              <div className="grid h-[34px] w-[34px] place-items-center rounded-full border border-[#E5E2DB] bg-[#EBE9E3] text-[11px] font-semibold text-primary">
                {initials(user.nama)}
              </div>
              <div>
                <p className="text-[13px] font-semibold leading-tight text-slate-800">{user.nama}</p>
                <p className="text-[11px] text-slate-500">{roleLabel(user.role)}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1200px] p-5 sm:p-7">
          {children}
          <footer className="mt-7 flex flex-col gap-1.5 border-t border-[#E5E2DB] pt-4 text-xs text-[#6B7280] sm:flex-row sm:justify-between">
            <span>Nexa Casemix v2.0.0</span>
            <span className="flex items-center gap-1.5">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Akses aman &amp; terenkripsi
            </span>
          </footer>
        </main>
      </div>
    </div>
  )
}
