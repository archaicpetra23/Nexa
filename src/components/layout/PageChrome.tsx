import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function PageHeader({
  title,
  description,
  icon: Icon,
  eyebrow = 'Nexa Casemix',
  actions,
}: {
  title: string
  description: string
  icon?: LucideIcon
  eyebrow?: string
  actions?: React.ReactNode
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="mb-1 flex items-center gap-1.5 text-[13px] font-medium text-primary">
          {Icon ? <Icon className="h-3.5 w-3.5" aria-hidden="true" /> : null}
          {eyebrow}
        </p>
        <h1 className="text-2xl font-semibold leading-tight text-[#1F2937]">{title}</h1>
        <p className="mt-1 text-sm text-[#6B7280]">{description}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-[#F0F1F2] text-[#626870]',
  pending: 'bg-[#FBF3E5] text-[#B7791F]',
  disetujui: 'bg-[#EAF4EE] text-[#2F7A4F]',
  ditolak: 'bg-[#F9EAEB] text-[#B54245]',
  aktif: 'bg-[#EAF4EE] text-[#2F7A4F]',
  selesai: 'bg-[#F0F1F2] text-[#626870]',
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  pending: 'Pending',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
  aktif: 'Aktif',
  selesai: 'Selesai',
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
        STATUS_STYLES[status] ?? STATUS_STYLES.draft,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {STATUS_LABELS[status] ?? status}
    </span>
  )
}

export function Panel({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className={cn('rounded-md border border-[#E5E2DB] bg-white shadow-card', className)}>
      {children}
    </section>
  )
}

export function PanelHead({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex min-h-[76px] flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
      <div>
        <h2 className="text-lg font-semibold text-[#1F2937]">{title}</h2>
        {description ? <p className="mt-0.5 text-[13px] text-[#6B7280]">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon
  title: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center px-6 py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-md bg-[#EDF1F4] text-primary">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <strong className="mt-4 text-sm font-semibold text-[#1F2937]">{title}</strong>
      <span className="mt-1 max-w-sm text-[13px] text-[#6B7280]">{description}</span>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function CodePill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded bg-[#EFEFEC] px-2 py-1 font-mono text-[13px] font-medium text-[#1F2937]">
      {children}
    </span>
  )
}

export function TableFooter({
  shown,
  total,
  label,
}: {
  shown: number
  total: number
  label: string
}) {
  return (
    <div className="flex min-h-[56px] flex-wrap items-center justify-between gap-2 border-t border-[#E5E2DB] px-5 py-3 text-[13px] text-[#6B7280] sm:px-6">
      <span>
        Menampilkan {shown} dari {total} {label}
      </span>
      <Link href="/dashboard" className="text-xs font-medium text-primary hover:underline">
        Nexa Casemix
      </Link>
    </div>
  )
}
