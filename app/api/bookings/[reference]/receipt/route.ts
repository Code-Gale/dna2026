import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { verifyBookingAccess } from '@/lib/services/registration'
import { uploadReceipt } from '@/lib/services/payments'
import { rateLimit } from '@/lib/rate-limit'
import { getEnv } from '@/config/env'

type RouteContext = { params: Promise<{ reference: string }> }

export async function POST(request: Request, context: RouteContext) {
  try {
    const env = getEnv()
    await getDbReady()
    const { reference } = await context.params

    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous'
    const limit = rateLimit(`receipt:${ip}`, 20)
    if (!limit.allowed) return fail('Too many requests', 'RATE_LIMITED', 429)

    const form = await request.formData()
    const email = String(form.get('email') || '')
    const token = String(form.get('token') || '')
    const file = form.get('receipt')

    if (!(file instanceof File)) return fail('Receipt file is required', 'VALIDATION_ERROR', 422)

    const booking = await verifyBookingAccess(reference, email, token || undefined)
    if (!booking) return fail('Booking not found', 'NOT_FOUND', 404)

    const payment = await uploadReceipt(booking._id, booking.reference, file)
    return ok({ paymentId: payment._id.toString(), paymentStatus: 'PAYMENT_SUBMITTED' })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Receipt upload failed'
    return fail(message, 'UPLOAD_FAILED', 400)
  }
}