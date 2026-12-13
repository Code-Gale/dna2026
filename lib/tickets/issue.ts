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

type AttendeeDoc = Awaited<ReturnType<typeof Attendee.findById>>
type BookingDoc = Awaited<ReturnType<typeof Booking.findById>>

async function emailAttendeeTicket(
  attendee: NonNullable<AttendeeDoc>,
  booking: NonNullable<BookingDoc>,
  ticketId: string,
  pdf: Buffer
) {
  return sendEmail({
    to: attendee.email,
    subject: 'Your LP38AR 2026 Event Ticket',
    html: emailTemplates.ticketIndividual(attendee.name, ticketId, booking.reference),
    type: 'TICKET_INDIVIDUAL',
    bookingId: booking._id,
    attendeeId: attendee._id,
    attachments: [{ filename: `${ticketId}.pdf`, content: pdf }],
  })
}

async function buildAndStoreAttendeePdf(
  attendee: NonNullable<AttendeeDoc>,
  booking: NonNullable<BookingDoc>,
  ticketId: string,
  qrPayload: string,
  storageKey: string
) {
  const settings = await getEventSettings()
  const pdf = await buildTicketPdf({
    attendeeName: attendee.name,
    ticketId,
    bookingReference: booking.reference,
    qrPayload,
    table: attendee.table || undefined,
    settings,
  })
  await putPrivateObject(storageKey, pdf, 'application/pdf')
  return pdf
}

export async function reissueOrIssueAttendeeTicket(attendeeId: Types.ObjectId, adminId: Types.ObjectId) {
  const attendee = await Attendee.findById(attendeeId)
  if (!attendee) throw new Error('Attendee not found')
  if (!attendee.table) throw new Error('Assign a table before reissuing the ticket')

  const booking = await Booking.findById(attendee.bookingId)
  if (!booking) throw new Error('Booking not found')
  if (booking.paymentStatus !== 'VERIFIED') {
    throw new Error('Payment must be verified before issuing tickets')
  }

  const existing = await Ticket.findOne({ attendeeId })
  const ticketId = existing?.ticketId ?? generateTicketId()
  const qrToken = generateQrToken()
  const qrTokenHash = hashToken(qrToken)
  const qrPayload = `${ticketId}.${qrToken}`
  const storageKey = existing?.pdfStorageKey ?? `tickets/${booking.reference}/${ticketId}.pdf`

  const pdf = await buildAndStoreAttendeePdf(attendee, booking, ticketId, qrPayload, storageKey)

  const nextStatus =
    existing?.status === 'CHECKED_IN' ? 'CHECKED_IN' : 'ISSUED'

  await Ticket.findOneAndUpdate(
    { attendeeId },
    {
      bookingId: booking._id,
      attendeeId: attendee._id,
      ticketId,
      qrTokenHash,
      pdfStorageKey: storageKey,
      status: nextStatus,
      issuedAt: existing?.issuedAt ?? new Date(),
      issuedBy: adminId,
      issuanceLocked: true,
      emailStatus: 'PENDING',
    },
    { upsert: true, new: true }
  )

  const email = await emailAttendeeTicket(attendee, booking, ticketId, pdf)
  await Ticket.updateOne(
    { attendeeId },
    { emailSentAt: new Date(), emailStatus: email.delivered ? 'SENT' : 'FAILED' }
  )

  const issuedCount = await Ticket.countDocuments({ bookingId: booking._id, status: { $in: ['ISSUED', 'CHECKED_IN'] } })
  const attendeeCount = await Attendee.countDocuments({ bookingId: booking._id })
  if (issuedCount >= attendeeCount) {
    await Booking.updateOne(
      { _id: booking._id },
      {
        ticketStatus: 'ISSUED',
        ticketsIssuedAt: new Date(),
        ticketsIssuedBy: adminId,
        ticketIssuanceInProgress: false,
      }
    )
  }

  await writeAuditLog({
    action: existing ? 'TICKET_REISSUED' : 'TICKET_ISSUED',
    actorId: adminId,
    entityType: 'Attendee',
    entityId: attendeeId.toString(),
    metadata: { ticketId, table: attendee.table },
  })

  return { ticketId, emailDelivered: email.delivered, reissued: Boolean(existing) }
}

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
      if (existing?.status === 'ISSUED' || existing?.status === 'CHECKED_IN') {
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

      const storageKey = `tickets/${booking.reference}/${ticketId}.pdf`
      const pdf = await buildTicketPdf({
        attendeeName: attendee.name,
        ticketId,
        bookingReference: booking.reference,
        qrPayload,
        table: attendee.table || undefined,
        settings,
      })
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

      const email = await emailAttendeeTicket(attendee, booking, ticketId, pdf)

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

  const email = await emailAttendeeTicket(attendee, booking, ticket.ticketId, pdf)

  await Ticket.updateOne(
    { _id: ticket._id },
    { emailSentAt: new Date(), emailStatus: email.delivered ? 'SENT' : 'FAILED' }
  )

  return email
}