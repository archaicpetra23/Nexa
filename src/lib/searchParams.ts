export interface PaginationParams {
  searchParams: Record<string, string | string[] | undefined>
}

export function readParam(
  searchParams: Record<string, string | string[] | undefined>,
  key: string,
  fallback = '',
) {
  const value = searchParams[key]
  return Array.isArray(value) ? (value[0] ?? fallback) : (value ?? fallback)
}

export function readPage(
  searchParams: Record<string, string | string[] | undefined>,
  defaultLimit = 10,
) {
  const page = Number(readParam(searchParams, 'page', '1'))
  const limit = Number(readParam(searchParams, 'limit', String(defaultLimit)))
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: Number.isInteger(limit) && limit > 0 && limit <= 100 ? limit : defaultLimit,
  }
}
