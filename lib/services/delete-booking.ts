import { Types } from 'mongoose'
import { Booking } from '@/models/Booking'
import { Attendee } from '@/models/Attendee'
import { Payment } from '@/models/Payment'
import { Ticket } from '@/models/Ticket'
import { EmailLog } from '@/models/EmailLog'
import { writeAuditLog } from '@/lib/audit'

export async function deleteBooking(bookingId: Types.ObjectId, adminId: Types.ObjectId) {
  const booking = await Booking.findById(bookingId)
  if (!booking) throw new Error('Booking not found')

  const reference = booking.reference
  const attendeeCount = booking.attendeeCount

  await Promise.all([
    EmailLog.deleteMany({ bookingId }),
    Ticket.deleteMany({ bookingId }),
    Payment.deleteMany({ bookingId }),
    Attendee.deleteMany({ bookingId }),
  ])

  await Booking.deleteOne({ _id: bookingId })

  await writeAuditLog({
    action: 'BOOKING_DELETED',
    actorId: adminId,
    entityType: 'Booking',
    entityId: bookingId.toString(),
    metadata: { reference, attendeeCount },
  })

  return { reference }
}