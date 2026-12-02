import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiPaginated, apiSuccess } from '@/lib/response'
import { klaimService } from '@/services/klaimService'
import { klaimCreateSchema, klaimSearchSchema } from '@/validators/klaim'
import { USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CLAIM_READERS = [
  USER_ROLES.ADMIN_TI,
  USER_ROLES.DOKTER_DPJP,
  USER_ROLES.PERAWAT,
  USER_ROLES.PETUGAS_CASEMIX,
  USER_ROLES.KEUANGAN,
  USER_ROLES.MANAJEMEN,
] as const

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request, CLAIM_READERS)
    const searchParams = request.nextUrl.searchParams
    const params = klaimSearchSchema.parse({
      status: searchParams.get('status') ?? 'all',
      tanggal_mulai: searchParams.get('tanggal_mulai') ?? undefined,
      tanggal_selesai: searchParams.get('tanggal_selesai') ?? undefined,
      page: searchParams.get('page') ?? '1',
      limit: searchParams.get('limit') ?? '10',
    })

    const data = await klaimService.list(params)
    return apiPaginated(data, 'Daftar klaim berhasil diambil')
  } catch (error) {
    return handleApiError(error)
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request, [USER_ROLES.PETUGAS_CASEMIX, USER_ROLES.ADMIN_TI])
    const body = await request.json()
    const input = klaimCreateSchema.parse(body)
    const data = await klaimService.create(user, input)
    return apiSuccess(data, 'Berkas klaim berhasil dibentuk', 201)
  } catch (error) {
    return handleApiError(error)
  }
}
