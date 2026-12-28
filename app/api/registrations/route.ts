import { getEnv } from '@/config/env'
import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { rateLimit } from '@/lib/rate-limit'
import {
  REGISTRATION_CLOSED_CODE,
  REGISTRATION_CLOSED_MESSAGE,
  ticketSalesAreOpen,
} from '@/lib/registration-sales'
import { getEventSettings } from '@/lib/settings'
import { createRegistration, registrationSchema } from '@/lib/services/registration'

export async function POST(request: Request) {
  try {
    const env = getEnv()
    await getDbReady()

    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous'
    const limit = rateLimit(`register:${ip}`, env.RATE_LIMIT_MAX)
    if (!limit.allowed) {
      return fail('Too many requests', 'RATE_LIMITED', 429)
    }

    const settings = await getEventSettings()
    if (!ticketSalesAreOpen(settings)) {
      return fail(REGISTRATION_CLOSED_MESSAGE, REGISTRATION_CLOSED_CODE, 403)
    }

    const body = await request.json()
    const parsed = registrationSchema.safeParse(body)
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message || 'Invalid registration payload', 'VALIDATION_ERROR', 422)
    }

    const idempotencyKey = request.headers.get('idempotency-key') || undefined
    const result = await createRegistration(parsed.data, idempotencyKey)

    return ok({
      reference: result.booking.reference,
      totalAmount: result.booking.totalAmount,
      unitPrice: result.booking.unitPrice,
      attendeeCount: result.booking.attendeeCount,
      pricingTier: result.booking.pricingTier,
      paymentStatus: result.booking.paymentStatus,
      duplicate: result.duplicate,
      verificationToken: result.verificationToken,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Registration failed'
    if (message === REGISTRATION_CLOSED_MESSAGE) {
      return fail(message, REGISTRATION_CLOSED_CODE, 403)
    }
    return fail(message, 'REGISTRATION_FAILED', 400)
  }
}