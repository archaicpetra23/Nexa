import type { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { handleApiError } from '@/lib/errors'
import { apiPaginated } from '@/lib/response'
import { adminService } from '@/services/adminService'
import { auditLogSearchSchema } from '@/validators/admin'
import { USER_ROLES } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request, [USER_ROLES.ADMIN_TI])
    const params = auditLogSearchSchema.parse({
      page: request.nextUrl.searchParams.get('page') ?? '1',
      limit: request.nextUrl.searchParams.get('limit') ?? '20',
    })

    const data = await adminService.listAuditLogs(user, params.page, params.limit)
    return apiPaginated(data, 'Audit trail berhasil diambil')
  } catch (error) {
    return handleApiError(error)
  }
}
