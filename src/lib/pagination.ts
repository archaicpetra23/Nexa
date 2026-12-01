import type { PaginatedData } from '@/types'

export function toPaginated<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
): PaginatedData<T> {
  return { items, total, page, limit }
}

export function paginationSkip(page: number, limit: number) {
  return (page - 1) * limit
}
