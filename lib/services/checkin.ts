import { Ticket } from '@/models/Ticket'
import { Attendee } from '@/models/Attendee'
import { Booking } from '@/models/Booking'
import { hashToken } from '@/lib/reference'
import { writeAuditLog } from '@/lib/audit'
import type { Types } from 'mongoose'

export async function checkInByQrPayload(payload: string, staffId: Types.ObjectId) {
  const [ticketId, token] = payload.split('.')
  if (!ticketId || !token) throw new Error('Invalid QR payload')

  const ticket = await Ticket.findOne({ ticketId: ticketId.toUpperCase() })
  if (!ticket) throw new Error('Ticket not found')
  if (ticket.status !== 'ISSUED' && ticket.status !== 'CHECKED_IN') {
    throw new Error('Ticket is not valid for check-in')
  }
  if (hashToken(token) !== ticket.qrTokenHash) throw new Error('Invalid ticket token')

  if (ticket.status === 'CHECKED_IN') {
    return { status: 'ALREADY_CHECKED_IN' as const, ticket }
  }

  const updated = await Ticket.findOneAndUpdate(
    { _id: ticket._id, status: 'ISSUED' },
    {
      status: 'CHECKED_IN',
      checkedInAt: new Date(),
      checkedInBy: staffId,
    },
    { new: true }
  )

  if (!updated) {
    const current = await Ticket.findById(ticket._id)
    if (current?.status === 'CHECKED_IN') {
      return { status: 'ALREADY_CHECKED_IN' as const, ticket: current }
    }
    throw new Error('Check-in conflict')
  }

  await writeAuditLog({
    action: 'CHECK_IN',
    actorId: staffId,
    entityType: 'Ticket',
    entityId: updated.ticketId,
  })

  const attendee = await Attendee.findById(updated.attendeeId)
  const booking = await Booking.findById(updated.bookingId)

  return {
    status: 'CHECKED_IN' as const,
    ticket: updated,
    attendee,
    booking,
  }
}

export async function checkInByTicketId(ticketId: string, staffId: Types.ObjectId) {
  const ticket = await Ticket.findOne({ ticketId: ticketId.toUpperCase() })
  if (!ticket) throw new Error('Ticket not found')
  if (ticket.status === 'CHECKED_IN') {
    return { status: 'ALREADY_CHECKED_IN' as const, ticket }
  }
  if (ticket.status !== 'ISSUED') throw new Error('Ticket is not issued')

  const updated = await Ticket.findOneAndUpdate(
    { _id: ticket._id, status: 'ISSUED' },
    { status: 'CHECKED_IN', checkedInAt: new Date(), checkedInBy: staffId },
    { new: true }
  )
  if (!updated) {
    return { status: 'ALREADY_CHECKED_IN' as const, ticket }
  }

  await writeAuditLog({
    action: 'CHECK_IN',
    actorId: staffId,
    entityType: 'Ticket',
    entityId: updated.ticketId,
  })

  const attendee = await Attendee.findById(updated.attendeeId)
  const booking = await Booking.findById(updated.bookingId)
  return { status: 'CHECKED_IN' as const, ticket: updated, attendee, booking }
}