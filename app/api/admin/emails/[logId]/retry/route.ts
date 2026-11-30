import { fail, ok } from '@/lib/api'
import { getAdminSession } from '@/lib/admin/session'
import { canIssueTickets } from '@/lib/auth/permissions'
import { retryFailedEmail } from '@/lib/email/send'

type RouteContext = { params: Promise<{ logId: string }> }

export async function POST(_request: Request, context: RouteContext) {
  const session = await getAdminSession()
  if (!session || !canIssueTickets(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)

  const { logId } = await context.params
  const result = await retryFailedEmail(logId)
  if (!result.delivered) return fail(result.error || 'Retry failed', 'EMAIL_RETRY_FAILED', 400)
  return ok(result)
}