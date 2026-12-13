import { Types } from 'mongoose'
import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getAdminSession } from '@/lib/admin/session'
import { canIssueTickets } from '@/lib/auth/permissions'
import { assignAttendeeTable } from '@/lib/services/attendee-table'
import { isDinnerTableId } from '@/lib/tables'
import { z } from 'zod'

type RouteContext = { params: Promise<{ id: string }> }

const bodySchema = z.object({
  table: z.string().min(1),
})

export async function POST(request: Request, context: RouteContext) {
  const session = await getAdminSession()
  if (!session || !canIssueTickets(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()

  const { id } = await context.params
  if (!Types.ObjectId.isValid(id)) return fail('Invalid attendee id', 'VALIDATION_ERROR', 422)

  const body = await request.json()
  const parsed = bodySchema.safeParse(body)
  if (!parsed.success || !isDinnerTableId(parsed.data.table)) {
    return fail('Invalid table selection', 'VALIDATION_ERROR', 422)
  }

  try {
    const result = await assignAttendeeTable(id, parsed.data.table, new Types.ObjectId(session.id))
    return ok({
      attendeeId: result.attendee._id.toString(),
      table: result.attendee.table,
      ticketId: result.ticket.ticketId,
      emailDelivered: result.ticket.emailDelivered,
      reissued: result.ticket.reissued,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Table assignment failed'
    return fail(message, 'TABLE_ASSIGN_FAILED', 400)
  }
}