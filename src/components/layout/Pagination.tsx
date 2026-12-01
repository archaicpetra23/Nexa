import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Pagination({
  page,
  limit,
  total,
  basePath,
  params = {},
}: {
  page: number
  limit: number
  total: number
  basePath: string
  params?: Record<string, string | undefined>
}) {
  const totalPages = Math.max(1, Math.ceil(total / limit))

  function href(target: number) {
    const query = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
      if (value) query.set(key, value)
    }
    query.set('page', String(target))
    query.set('limit', String(limit))
    return `${basePath}?${query.toString()}`
  }

  return (
    <nav
      aria-label="Navigasi halaman"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E2DB] px-5 py-3 text-[13px] text-[#6B7280] sm:px-6"
    >
      <span>
        Menampilkan {total === 0 ? 0 : (page - 1) * limit + 1}-
        {Math.min(page * limit, total)} dari {total} data
      </span>
      <div className="flex items-center gap-1.5">
        <Link
          href={href(Math.max(1, page - 1))}
          aria-disabled={page <= 1}
          className={cn(
            'inline-flex h-8 items-center gap-1 rounded-md border border-[#E5E2DB] bg-white px-2.5 font-medium text-slate-600 hover:bg-[#F7F6F3]',
            page <= 1 && 'pointer-events-none opacity-40',
          )}
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Sebelumnya
        </Link>
        <span className="px-2 text-xs font-medium text-slate-500">
          {page} / {totalPages}
        </span>
        <Link
          href={href(Math.min(totalPages, page + 1))}
          aria-disabled={page >= totalPages}
          className={cn(
            'inline-flex h-8 items-center gap-1 rounded-md border border-[#E5E2DB] bg-white px-2.5 font-medium text-slate-600 hover:bg-[#F7F6F3]',
            page >= totalPages && 'pointer-events-none opacity-40',
          )}
        >
          Berikutnya
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </nav>
  )
}
