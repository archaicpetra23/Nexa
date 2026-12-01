import { apiSuccess } from '@/lib/response'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  return apiSuccess(
    {
      status: 'ok',
      service: 'nexa',
      timestamp: new Date().toISOString(),
    },
    'Nexa API running',
  )
}
