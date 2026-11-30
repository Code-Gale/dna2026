import { EmailLog } from '@/models/EmailLog'
import type { EmailType } from '@/lib/constants'
import type { Types } from 'mongoose'
import { getMailTransporter, getSenderAddress, verifySmtpConnection } from '@/lib/email/transporter'
import { Ticket } from '@/models/Ticket'

type SendEmailInput = {
  to: string
  subject: string
  html: string
  type: EmailType
  bookingId?: Types.ObjectId
  attendeeId?: Types.ObjectId
  attachments?: { filename: string; content: Buffer }[]
}

export async function sendEmail(input: SendEmailInput) {
  const log = await EmailLog.create({
    recipient: input.to.toLowerCase(),
    type: input.type,
    bookingId: input.bookingId,
    attendeeId: input.attendeeId,
    status: 'QUEUED',
    subject: input.subject,
    html: input.html,
    hasAttachments: Boolean(input.attachments?.length),
  })

  const mailer = getMailTransporter()
  const from = getSenderAddress()

  if (!mailer || !from) {
    await EmailLog.findByIdAndUpdate(log._id, {
      status: 'FAILED',
      error: 'Gmail SMTP is not configured (GMAIL_USER / GMAIL_APP_PASSWORD)',
      sentAt: new Date(),
    })
    return {
      logId: log._id.toString(),
      delivered: false,
      error: 'Gmail SMTP is not configured (GMAIL_USER / GMAIL_APP_PASSWORD)',
    }
  }

  const verify = await verifySmtpConnection()
  if (!verify.ok) {
    await EmailLog.findByIdAndUpdate(log._id, {
      status: 'FAILED',
      error: verify.error || 'SMTP verification failed',
      sentAt: new Date(),
      retryCount: 1,
    })
    return { logId: log._id.toString(), delivered: false, error: verify.error || 'SMTP verification failed' }
  }

  try {
    const info = await mailer.sendMail({
      from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      attachments: input.attachments?.map((item) => ({
        filename: item.filename,
        content: item.content,
      })),
    })

    const accepted = Array.isArray(info.accepted) ? info.accepted : []
    const rejected = Array.isArray(info.rejected) ? info.rejected : []
    const delivered = accepted.length > 0 && rejected.length === 0

    if (!delivered) {
      await EmailLog.findByIdAndUpdate(log._id, {
        status: 'FAILED',
        error: `SMTP rejected recipients: ${rejected.join(', ') || 'unknown'}`,
        providerId: info.messageId,
        sentAt: new Date(),
        retryCount: 1,
      })
      return {
        logId: log._id.toString(),
        delivered: false,
        error: `SMTP rejected recipients: ${rejected.join(', ') || 'unknown'}`,
      }
    }

    await EmailLog.findByIdAndUpdate(log._id, {
      status: 'SENT',
      providerId: info.messageId,
      sentAt: new Date(),
    })

    return { logId: log._id.toString(), delivered: true, providerId: info.messageId }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Email send failed'
    await EmailLog.findByIdAndUpdate(log._id, {
      status: 'FAILED',
      error: message,
      sentAt: new Date(),
      retryCount: 1,
    })
    return { logId: log._id.toString(), delivered: false, error: message }
  }
}

export async function retryFailedEmail(logId: string) {
  const log = await EmailLog.findById(logId)
  if (!log || log.status !== 'FAILED') {
    return { delivered: false, error: 'Email log not eligible for retry' }
  }

  await EmailLog.findByIdAndUpdate(logId, { $inc: { retryCount: 1 } })

  if (log.type === 'TICKET_INDIVIDUAL' && log.attendeeId) {
    const ticket = await Ticket.findOne({ attendeeId: log.attendeeId, status: { $in: ['ISSUED', 'CHECKED_IN'] } })
    if (!ticket) {
      return { delivered: false, error: 'Ticket not found for safe ticket email retry' }
    }
    const { retryTicketEmail } = await import('@/lib/tickets/issue')
    const result = await retryTicketEmail(ticket.ticketId)
    return { delivered: result.delivered, error: result.error, logId }
  }

  if (!log.subject || !log.html) {
    return { delivered: false, error: 'Stored email payload missing; cannot retry' }
  }

  return sendEmail({
    to: log.recipient,
    subject: log.subject,
    html: log.html,
    type: log.type as EmailType,
    bookingId: log.bookingId ?? undefined,
    attendeeId: log.attendeeId ?? undefined,
  })
}