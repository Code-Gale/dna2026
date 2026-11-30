import crypto from 'crypto'
import { z } from 'zod'
import { Booking } from '@/models/Booking'
import { Attendee } from '@/models/Attendee'
import { generateBookingReference, hashToken } from '@/lib/reference'
import { getEventSettings } from '@/lib/settings'
import { calculateTotal, resolvePricing } from '@/lib/pricing'
import { normalizeEmail, trimText } from '@/lib/sanitize'

export const registrationSchema = z.object({
  contact: z.object({
    name: z.string().min(2).max(120),
    email: z.string().email().max(200),
    phone: z.string().min(7).max(30),
  }),
  attendees: z
    .array(
      z.object({
        name: z.string().min(2).max(120),
        email: z.string().email().max(200),
        phone: z.string().min(7).max(30),
        church: z.string().min(2).max(200),
      })
    )
    .min(1)
    .max(50),
})

export function buildIdempotencyKey(contactEmail: string, attendees: z.infer<typeof registrationSchema>['attendees']) {
  const payload = JSON.stringify({
    contactEmail: normalizeEmail(contactEmail),
    attendees: attendees.map((item) => ({
      name: trimText(item.name, 120),
      email: normalizeEmail(item.email),
      phone: trimText(item.phone, 30),
      church: trimText(item.church, 200),
    })),
  })
  return crypto.createHash('sha256').update(payload).digest('hex')
}

export async function createRegistration(input: z.infer<typeof registrationSchema>, idempotencyKey?: string) {
  const settings = await getEventSettings()
  if (!settings.ticketSalesOpen) {
    throw new Error('Ticket sales are currently closed')
  }

  const idemKey = idempotencyKey || buildIdempotencyKey(input.contact.email, input.attendees)
  const recent = await Booking.findOne({ idempotencyKey: idemKey }).sort({ createdAt: -1 })
  const recentCreatedAt = recent?.createdAt instanceof Date ? recent.createdAt.getTime() : 0
  if (recent && recentCreatedAt && Date.now() - recentCreatedAt < 10 * 60 * 1000) {
    return {
      booking: recent,
      duplicate: true,
      verificationToken: undefined,
    }
  }

  const { tier, unitPrice } = resolvePricing(settings)
  const attendeeCount = input.attendees.length
  const totalAmount = calculateTotal(unitPrice, attendeeCount)

  let reference = generateBookingReference()
  let exists = await Booking.findOne({ reference })
  while (exists) {
    reference = generateBookingReference()
    exists = await Booking.findOne({ reference })
  }

  const verificationToken = crypto.randomBytes(24).toString('base64url')
  const verificationTokenHash = hashToken(verificationToken)

  const booking = await Booking.create({
    reference,
    contactName: trimText(input.contact.name, 120),
    contactEmail: normalizeEmail(input.contact.email),
    contactPhone: trimText(input.contact.phone, 30),
    unitPrice,
    totalAmount,
    attendeeCount,
    pricingTier: tier,
    paymentStatus: 'PENDING',
    ticketStatus: 'NOT_ISSUED',
    idempotencyKey: idemKey,
    verificationTokenHash,
  })

  try {
    await Attendee.insertMany(
      input.attendees.map((attendee) => ({
        bookingId: booking._id,
        name: trimText(attendee.name, 120),
        email: normalizeEmail(attendee.email),
        phone: trimText(attendee.phone, 30),
        church: trimText(attendee.church, 200),
      }))
    )
  } catch (error) {
    await Booking.deleteOne({ _id: booking._id })
    throw error
  }

  return { booking, duplicate: false, verificationToken }
}

export async function verifyBookingAccess(reference: string, email: string, token?: string) {
  const booking = await Booking.findOne({ reference: reference.toUpperCase() })
  if (!booking) return null
  if (normalizeEmail(email) !== booking.contactEmail) return null
  if (token && booking.verificationTokenHash && hashToken(token) !== booking.verificationTokenHash) {
    return null
  }
  return booking
}