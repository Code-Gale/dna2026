import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getAdminSession } from '@/lib/admin/session'
import { canIssueTickets } from '@/lib/auth/permissions'
import { retryTicketEmail } from '@/lib/tickets/issue'
import { writeAuditLog } from '@/lib/audit'
import { Types } from 'mongoose'

type RouteContext = { params: Promise<{ ticketId: string }> }

export async function POST(_request: Request, context: RouteContext) {
  const session = await getAdminSession()
  if (!session || !canIssueTickets(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()

  const { ticketId } = await context.params
  try {
    const result = await retryTicketEmail(ticketId.toUpperCase())
    await writeAuditLog({
      action: 'TICKET_EMAIL_RETRY',
      actorId: new Types.ObjectId(session.id),
      entityType: 'Ticket',
      entityId: ticketId,
      metadata: { delivered: result.delivered },
    })
    return ok(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Resend failed'
    return fail(message, 'RESEND_FAILED', 400)
  }
}