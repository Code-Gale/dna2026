import { Booking } from '@/models/Booking'
import { Attendee } from '@/models/Attendee'
import { Ticket } from '@/models/Ticket'
import { generateQrToken, generateTicketId, hashToken } from '@/lib/reference'
import { getEventSettings } from '@/lib/settings'
import { buildTicketPdf } from '@/lib/tickets/pdf'
import { putPrivateObject } from '@/lib/storage'
import { sendEmail } from '@/lib/email/send'
import { emailTemplates } from '@/lib/email/templates'
import { writeAuditLog } from '@/lib/audit'
import type { Types } from 'mongoose'

export async function issueTicketsForBooking(bookingId: Types.ObjectId, adminId: Types.ObjectId) {
  const booking = await Booking.findById(bookingId)
  if (!booking) throw new Error('Booking not found')
  if (booking.paymentStatus !== 'VERIFIED') throw new Error('Payment not verified')
  if (booking.ticketStatus === 'ISSUED') return { alreadyIssued: true }

  const locked = await Booking.findOneAndUpdate(
    { _id: bookingId, ticketIssuanceInProgress: { $ne: true }, ticketStatus: { $ne: 'ISSUED' } },
    { $set: { ticketIssuanceInProgress: true } },
    { new: true }
  )
  if (!locked) {
    const current = await Booking.findById(bookingId)
    if (current?.ticketStatus === 'ISSUED') return { alreadyIssued: true }
    throw new Error('Ticket issuance already in progress')
  }

  try {
    const attendees = await Attendee.find({ bookingId })
    const settings = await getEventSettings()
    const results: { attendeeId: string; ticketId: string; emailDelivered: boolean }[] = []

    for (const attendee of attendees) {
      const existing = await Ticket.findOne({ attendeeId: attendee._id })
      if (existing?.status === 'ISSUED') {
        results.push({
          attendeeId: attendee._id.toString(),
          ticketId: existing.ticketId,
          emailDelivered: existing.emailStatus === 'SENT',
        })
        continue
      }

      const ticketId = generateTicketId()
      const qrToken = generateQrToken()
      const qrTokenHash = hashToken(qrToken)
      const qrPayload = `${ticketId}.${qrToken}`

      const pdf = await buildTicketPdf({
        attendeeName: attendee.name,
        ticketId,
        bookingReference: booking.reference,
        qrPayload,
        settings,
      })

      const storageKey = `tickets/${booking.reference}/${ticketId}.pdf`
      await putPrivateObject(storageKey, pdf, 'application/pdf')

      await Ticket.findOneAndUpdate(
        { attendeeId: attendee._id },
        {
          bookingId: booking._id,
          attendeeId: attendee._id,
          ticketId,
          qrTokenHash,
          pdfStorageKey: storageKey,
          status: 'ISSUED',
          issuedAt: new Date(),
          issuedBy: adminId,
          issuanceLocked: true,
          emailStatus: 'PENDING',
        },
        { upsert: true, new: true }
      )

      const email = await sendEmail({
        to: attendee.email,
        subject: 'Your LP38AR 2026 Event Ticket',
        html: emailTemplates.ticketIndividual(attendee.name, ticketId, booking.reference),
        type: 'TICKET_INDIVIDUAL',
        bookingId: booking._id,
        attendeeId: attendee._id,
        attachments: [{ filename: `${ticketId}.pdf`, content: pdf }],
      })

      await Ticket.updateOne(
        { attendeeId: attendee._id },
        {
          emailSentAt: new Date(),
          emailStatus: email.delivered ? 'SENT' : 'FAILED',
        }
      )

      results.push({
        attendeeId: attendee._id.toString(),
        ticketId,
        emailDelivered: email.delivered,
      })
    }

    await Booking.updateOne(
      { _id: bookingId },
      {
        ticketStatus: 'ISSUED',
        ticketsIssuedAt: new Date(),
        ticketsIssuedBy: adminId,
        ticketIssuanceInProgress: false,
      }
    )

    await sendEmail({
      to: booking.contactEmail,
      subject: 'Tickets issued for your LP38AR booking',
      html: emailTemplates.ticketSummary(booking.reference, attendees.length),
      type: 'TICKET_SUMMARY',
      bookingId: booking._id,
    })

    await writeAuditLog({
      action: 'TICKETS_ISSUED',
      actorId: adminId,
      entityType: 'Booking',
      entityId: bookingId.toString(),
      metadata: { count: results.length },
    })

    return { alreadyIssued: false, tickets: results }
  } catch (error) {
    await Booking.updateOne({ _id: bookingId }, { ticketIssuanceInProgress: false })
    throw error
  }
}

export async function retryTicketEmail(ticketId: string) {
  const ticket = await Ticket.findOne({ ticketId })
  if (!ticket || !ticket.pdfStorageKey) throw new Error('Ticket not found')
  const attendee = await Attendee.findById(ticket.attendeeId)
  const booking = await Booking.findById(ticket.bookingId)
  if (!attendee || !booking) throw new Error('Related records missing')

  const { getPrivateObjectBuffer } = await import('@/lib/storage')
  const pdf = await getPrivateObjectBuffer(ticket.pdfStorageKey)

  const email = await sendEmail({
    to: attendee.email,
    subject: 'Your LP38AR 2026 Event Ticket',
    html: emailTemplates.ticketIndividual(attendee.name, ticket.ticketId, booking.reference),
    type: 'TICKET_INDIVIDUAL',
    bookingId: booking._id,
    attendeeId: attendee._id,
    attachments: [{ filename: `${ticket.ticketId}.pdf`, content: pdf }],
  })

  await Ticket.updateOne(
    { _id: ticket._id },
    { emailSentAt: new Date(), emailStatus: email.delivered ? 'SENT' : 'FAILED' }
  )

  return email
}