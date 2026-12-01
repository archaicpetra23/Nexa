import { Prisma } from '@prisma/client'
import type { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { apiError } from '@/lib/response'

export class AppError extends Error {
  readonly statusCode: number
  readonly code: string

  constructor(message: string, statusCode = 400, code = 'APP_ERROR') {
    super(message)
    this.name = new.target.name
    this.statusCode = statusCode
    this.code = code
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Sesi tidak valid atau sudah berakhir') {
    super(message, 401, 'UNAUTHORIZED')
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Anda tidak memiliki izin untuk tindakan ini') {
    super(message, 403, 'FORBIDDEN')
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Data tidak ditemukan') {
    super(message, 404, 'NOT_FOUND')
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Data sudah terdaftar') {
    super(message, 409, 'CONFLICT')
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Data yang dikirim tidak valid') {
    super(message, 422, 'VALIDATION_ERROR')
  }
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    const firstIssue = error.issues[0]?.message ?? 'Data yang dikirim tidak valid'
    return apiError(firstIssue, 422)
  }

  if (error instanceof AppError) {
    return apiError(error.message, error.statusCode)
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      return apiError('Data sudah terdaftar dan tidak boleh duplikat', 409)
    }
    if (error.code === 'P2025') {
      return apiError('Data tidak ditemukan', 404)
    }
    if (error.code === 'P2003') {
      return apiError('Data masih terhubung dengan catatan lain', 409)
    }
  }

  console.error('[api] Unhandled error', error)
  return apiError('Terjadi kesalahan pada server', 500)
}
