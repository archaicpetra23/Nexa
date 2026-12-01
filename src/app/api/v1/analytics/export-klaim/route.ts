import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { analyticsService } from '@/services/analyticsService'
import { klaimExportSchema } from '@/validators/klaim'
import { USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request, [
      USER_ROLES.ADMIN_TI,
      USER_ROLES.PETUGAS_CASEMIX,
      USER_ROLES.KEUANGAN,
      USER_ROLES.MANAJEMEN,
    ])

    const exportInput = klaimExportSchema.parse({
      format: request.nextUrl.searchParams.get('format') ?? 'csv',
      status: request.nextUrl.searchParams.get('status') ?? 'disetujui',
      tanggal_mulai: request.nextUrl.searchParams.get('tanggal_mulai') ?? undefined,
      tanggal_selesai: request.nextUrl.searchParams.get('tanggal_selesai') ?? undefined,
    })

    const result = await analyticsService.exportClaims({
      format: exportInput.format,
      status: exportInput.status,
      tanggalMulai: exportInput.tanggal_mulai,
      tanggalSelesai: exportInput.tanggal_selesai,
    })

    return new NextResponse(result.body, {
      status: 200,
      headers: {
        'Content-Type': result.contentType,
        'Content-Disposition': `attachment; filename="${result.filename}"`,
        'Cache-Control': 'no-store, max-age=0',
      },
    })
  } catch (error) {
    return handleApiError(error)
  }
}
