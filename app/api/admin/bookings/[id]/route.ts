import { Types } from 'mongoose'
import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getAdminSession } from '@/lib/admin/session'
import { canDeleteRegistrations } from '@/lib/auth/permissions'
import { deleteBooking } from '@/lib/services/delete-booking'
import { Booking } from '@/models/Booking'
import { Attendee } from '@/models/Attendee'
import { Payment } from '@/models/Payment'
import { Ticket } from '@/models/Ticket'

type RouteContext = { params: Promise<{ id: string }> }

export async function GET(_request: Request, context: RouteContext) {
  const session = await getAdminSession()
  if (!session) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()
  const { id } = await context.params

  const booking = await Booking.findById(id)
  if (!booking) return fail('Booking not found', 'NOT_FOUND', 404)

  const [attendees, payments, tickets] = await Promise.all([
    Attendee.find({ bookingId: booking._id }),
    Payment.find({ bookingId: booking._id }).sort({ createdAt: -1 }),
    Ticket.find({ bookingId: booking._id }),
  ])

  return ok({ booking, attendees, payments, tickets })
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getAdminSession()
  if (!session || !canDeleteRegistrations(session.role)) {
    return fail('Unauthorized', 'UNAUTHORIZED', 401)
  }
  await getDbReady()
  const { id } = await context.params
  if (!Types.ObjectId.isValid(id)) return fail('Invalid booking id', 'VALIDATION_ERROR', 422)

  try {
    const result = await deleteBooking(new Types.ObjectId(id), new Types.ObjectId(session.id))
    return ok(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Delete failed'
    return fail(message, 'DELETE_FAILED', 400)
  }
}