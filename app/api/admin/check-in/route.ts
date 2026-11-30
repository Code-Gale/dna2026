import { z } from 'zod'
import { Types } from 'mongoose'
import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getAdminSession } from '@/lib/admin/session'
import { canCheckIn } from '@/lib/auth/permissions'
import { checkInByQrPayload, checkInByTicketId } from '@/lib/services/checkin'

const schema = z.object({
  qrPayload: z.string().optional(),
  ticketId: z.string().optional(),
})

export async function POST(request: Request) {
  const session = await getAdminSession()
  if (!session || !canCheckIn(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()

  const body = await request.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) return fail('Invalid check-in payload', 'VALIDATION_ERROR', 422)
  if (!parsed.data.qrPayload && !parsed.data.ticketId) {
    return fail('Provide qrPayload or ticketId', 'VALIDATION_ERROR', 422)
  }

  try {
    const staffId = new Types.ObjectId(session.id)
    const result = parsed.data.qrPayload
      ? await checkInByQrPayload(parsed.data.qrPayload, staffId)
      : await checkInByTicketId(parsed.data.ticketId!, staffId)
  return ok({
      status: result.status,
      ticket: result.ticket,
      attendee: result.attendee,
      booking: result.booking,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Check-in failed'
    return fail(message, 'CHECKIN_FAILED', 400)
  }
}