import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getDashboardStats } from '@/lib/admin/stats'
import { getAdminSession } from '@/lib/admin/session'

export async function GET(request: Request) {
  const session = await getAdminSession()
  if (!session) return fail('Unauthorized', 'UNAUTHORIZED', 401)

  await getDbReady()
  const url = new URL(request.url)
  const from = url.searchParams.get('from')
  const to = url.searchParams.get('to')

  const stats = await getDashboardStats(from ? new Date(from) : undefined, to ? new Date(to) : undefined)
  return ok(stats)
}