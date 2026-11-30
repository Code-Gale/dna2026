import { Booking } from '@/models/Booking'
import { Payment } from '@/models/Payment'
import { sendEmail } from '@/lib/email/send'
import { emailTemplates } from '@/lib/email/templates'
import { writeAuditLog } from '@/lib/audit'
import { ALLOWED_RECEIPT_MIME, MAX_RECEIPT_BYTES } from '@/lib/constants'
import { putPrivateObject } from '@/lib/storage'
import type { Types } from 'mongoose'

export function validateReceiptFile(file: File) {
  if (!ALLOWED_RECEIPT_MIME.includes(file.type as (typeof ALLOWED_RECEIPT_MIME)[number])) {
    throw new Error('Invalid receipt file type')
  }
  if (file.size > MAX_RECEIPT_BYTES) {
    throw new Error('Receipt file is too large')
  }
}

export async function uploadReceipt(bookingId: Types.ObjectId, reference: string, file: File) {
  validateReceiptFile(file)
  const booking = await Booking.findById(bookingId)
  if (!booking) throw new Error('Booking not found')
  if (!['PENDING', 'REJECTED', 'REPLACEMENT_REQUESTED'].includes(booking.paymentStatus)) {
    throw new Error('Receipt upload is not allowed for the current payment status')
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const ext = file.type.includes('png') ? 'png' : file.type.includes('webp') ? 'webp' : 'jpg'
  const storageKey = `receipts/${reference}/${Date.now()}.${ext}`
  await putPrivateObject(storageKey, buffer, file.type)

  await Payment.updateMany({ bookingId, isActive: true }, { $set: { isActive: false, status: 'SUPERSEDED' } })

  const payment = await Payment.create({
    bookingId,
    storageKey,
    mimeType: file.type,
    fileSize: file.size,
    status: 'SUBMITTED',
    isActive: true,
  })

  await Booking.updateOne(
    { _id: bookingId },
    {
      paymentStatus: 'PAYMENT_SUBMITTED',
      activePaymentId: payment._id,
    }
  )

  await sendEmail({
      to: booking.contactEmail,
      subject: 'Your DNA 2026 Registration Has Been Received',
      html: emailTemplates.registrationReceipt(reference),
      type: 'REGISTRATION_RECEIPT',
      bookingId: booking._id,
    })

  return payment
}

export async function verifyPayment(paymentId: string, adminId: Types.ObjectId, notes?: string) {
  const payment = await Payment.findById(paymentId)
  if (!payment || !payment.isActive) throw new Error('Payment record not found')

  const booking = await Booking.findOneAndUpdate(
    {
      _id: payment.bookingId,
      paymentStatus: { $in: ['PAYMENT_SUBMITTED', 'REPLACEMENT_REQUESTED'] },
    },
    { paymentStatus: 'VERIFIED' },
    { new: true }
  )
  if (!booking) throw new Error('Booking is not eligible for verification')

  await Payment.updateOne(
    { _id: payment._id },
    {
      status: 'APPROVED',
      decisionAt: new Date(),
      decidedBy: adminId,
      notes: notes || '',
    }
  )

  await writeAuditLog({
    action: 'PAYMENT_VERIFIED',
    actorId: adminId,
    entityType: 'Payment',
    entityId: paymentId,
    metadata: { bookingId: booking._id.toString(), notes },
  })

  await sendEmail({
      to: booking.contactEmail,
      subject: 'Payment verified — LP38AR 2026',
      html: emailTemplates.paymentVerified(booking.reference),
      type: 'PAYMENT_VERIFIED',
      bookingId: booking._id,
    })

  return booking
}

export async function rejectPayment(paymentId: string, adminId: Types.ObjectId, notes: string) {
  const payment = await Payment.findById(paymentId)
  if (!payment || !payment.isActive) throw new Error('Payment record not found')

  const booking = await Booking.findOneAndUpdate(
    { _id: payment.bookingId, paymentStatus: 'PAYMENT_SUBMITTED' },
    { paymentStatus: 'REJECTED' },
    { new: true }
  )
  if (!booking) throw new Error('Booking is not eligible for rejection')

  await Payment.updateOne(
    { _id: payment._id },
    { status: 'REJECTED', decisionAt: new Date(), decidedBy: adminId, notes }
  )

  await writeAuditLog({
    action: 'PAYMENT_REJECTED',
    actorId: adminId,
    entityType: 'Payment',
    entityId: paymentId,
    metadata: { notes },
  })

  await sendEmail({
    to: booking.contactEmail,
    subject: 'Payment verification update — LP38AR 2026',
    html: emailTemplates.paymentRejected(booking.reference, notes),
    type: 'PAYMENT_REJECTED',
    bookingId: booking._id,
  })

  return booking
}

export async function requestReplacement(paymentId: string, adminId: Types.ObjectId, notes: string) {
  const payment = await Payment.findById(paymentId)
  if (!payment) throw new Error('Payment record not found')
  const booking = await Booking.findByIdAndUpdate(
    payment.bookingId,
    { paymentStatus: 'REPLACEMENT_REQUESTED' },
    { new: true }
  )
  if (!booking) throw new Error('Booking not found')

  await writeAuditLog({
    action: 'REPLACEMENT_REQUESTED',
    actorId: adminId,
    entityType: 'Payment',
    entityId: paymentId,
    metadata: { notes },
  })

  await sendEmail({
    to: booking.contactEmail,
    subject: 'Replacement receipt needed — LP38AR 2026',
    html: emailTemplates.replacementRequested(booking.reference, notes),
    type: 'REPLACEMENT_REQUESTED',
    bookingId: booking._id,
  })

  return booking
}