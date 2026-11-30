import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getAdminSession } from '@/lib/admin/session'
import { canManagePayments } from '@/lib/auth/permissions'
import { Payment } from '@/models/Payment'
import { Booking } from '@/models/Booking'

export async function GET(request: Request) {
  const session = await getAdminSession()
  if (!session || !canManagePayments(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()

  const url = new URL(request.url)
  const activeOnly = url.searchParams.get('active') !== 'false'
  const filter: Record<string, unknown> = activeOnly ? { isActive: true, status: 'SUBMITTED' } : {}

  const payments = await Payment.find(filter).sort({ submittedAt: -1 }).limit(100)
  const bookingIds = payments.map((item) => item.bookingId)
  const bookings = await Booking.find({ _id: { $in: bookingIds } })
  const bookingMap = new Map(bookings.map((item) => [item._id.toString(), item]))

  return ok({
    data: payments.map((payment) => ({
      payment,
      booking: bookingMap.get(payment.bookingId.toString()) || null,
    })),
  })
}