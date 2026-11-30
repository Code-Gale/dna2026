import { Types } from 'mongoose'
import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getAdminSession } from '@/lib/admin/session'
import { canIssueTickets } from '@/lib/auth/permissions'
import { issueTicketsForBooking } from '@/lib/tickets/issue'

type RouteContext = { params: Promise<{ id: string }> }

export async function POST(_request: Request, context: RouteContext) {
  const session = await getAdminSession()
  if (!session || !canIssueTickets(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()

  const { id } = await context.params
  if (!Types.ObjectId.isValid(id)) return fail('Invalid booking id', 'VALIDATION_ERROR', 422)

  try {
    const result = await issueTicketsForBooking(new Types.ObjectId(id), new Types.ObjectId(session.id))
    return ok(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Ticket issuance failed'
    return fail(message, 'ISSUE_FAILED', 409)
  }
}