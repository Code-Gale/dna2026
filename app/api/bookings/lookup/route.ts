import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { Attendee } from '@/models/Attendee'
import { getEventSettings } from '@/lib/settings'
import { verifyBookingAccess } from '@/lib/services/registration'
import { z } from 'zod'

const lookupSchema = z.object({
  reference: z.string().min(5),
  email: z.string().email(),
  token: z.string().optional(),
})

export async function POST(request: Request) {
  try {
    await getDbReady()
    const body = await request.json()
    const parsed = lookupSchema.safeParse(body)
    if (!parsed.success) return fail('Invalid lookup request', 'VALIDATION_ERROR', 422)

    const booking = await verifyBookingAccess(parsed.data.reference, parsed.data.email, parsed.data.token)
    if (!booking) return fail('Booking not found', 'NOT_FOUND', 404)

    const attendees = await Attendee.find({ bookingId: booking._id }).select('name email phone church')
    const settings = await getEventSettings()

    return ok({
      booking: {
        reference: booking.reference,
        contactName: booking.contactName,
        contactEmail: booking.contactEmail,
        contactPhone: booking.contactPhone,
        unitPrice: booking.unitPrice,
        totalAmount: booking.totalAmount,
        attendeeCount: booking.attendeeCount,
        pricingTier: booking.pricingTier,
        paymentStatus: booking.paymentStatus,
        ticketStatus: booking.ticketStatus,
        createdAt: booking.createdAt,
      },
      attendees,
      bank: {
        bankName: settings.bankName,
        accountName: settings.accountName,
        accountNumber: settings.accountNumber,
        demoNotice: settings.bankDemoNotice,
        paymentInstructions: settings.paymentInstructions,
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Lookup failed'
    return fail(message, 'LOOKUP_FAILED', 400)
  }
}