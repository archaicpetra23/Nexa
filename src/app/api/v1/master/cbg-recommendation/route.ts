import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiSuccess } from '@/lib/response'
import { masterService } from '@/services/masterService'
import { ALL_USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const querySchema = z.object({
  icd10_primer: z.string().trim().min(1, 'Kode ICD-10 primer wajib diisi'),
  tindakan: z.string().trim().optional().default(''),
})

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request, ALL_USER_ROLES)
    const input = querySchema.parse({
      icd10_primer: request.nextUrl.searchParams.get('icd10_primer') ?? '',
      tindakan: request.nextUrl.searchParams.get('tindakan') ?? '',
    })

    const codes = input.tindakan
      .split(',')
      .map((code) => code.trim())
      .filter(Boolean)

    const data = await masterService.recommendation(input.icd10_primer, codes)
    return apiSuccess(data, 'Rekomendasi INA-CBGs berhasil dihitung')
  } catch (error) {
    return handleApiError(error)
  }
}
