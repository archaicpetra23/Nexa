import { NextResponse } from 'next/server'
import type { ApiResponse, PaginatedData } from '@/types'

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
} as const

export function apiSuccess<T>(
  data: T,
  message = 'Operasi berhasil',
  status = 200,
): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    { success: true, message, data },
    { status, headers: NO_STORE_HEADERS },
  )
}

export function apiError(
  message: string,
  status = 400,
): NextResponse<ApiResponse<never>> {
  return NextResponse.json(
    { success: false, message, data: null },
    { status, headers: NO_STORE_HEADERS },
  )
}

export function apiPaginated<T>(
  data: PaginatedData<T>,
  message = 'Data berhasil diambil',
): NextResponse<ApiResponse<PaginatedData<T>>> {
  return apiSuccess(data, message)
}
