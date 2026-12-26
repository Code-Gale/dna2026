import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getAdminSession } from '@/lib/admin/session'
import { Attendee } from '@/models/Attendee'
import { Booking } from '@/models/Booking'
import { isDinnerTableId } from '@/lib/tables'

export async function GET(request: Request) {
  const session = await getAdminSession()
  if (!session) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()

  const url = new URL(request.url)
  const page = Math.max(1, Number(url.searchParams.get('page') || 1))
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit') || 20)))
  const search = url.searchParams.get('q')?.trim()
  const paymentStatus = url.searchParams.get('paymentStatus')
  const ticketStatus = url.searchParams.get('ticketStatus')
  const table = url.searchParams.get('table')?.trim()
  const sort = url.searchParams.get('sort') || '-createdAt'

  const filter: Record<string, unknown> = {}
  if (table) {
    if (!isDinnerTableId(table)) return fail('Invalid table filter', 'VALIDATION_ERROR', 422)
    const bookingIds = await Attendee.distinct('bookingId', { table })
    filter._id = { $in: bookingIds }
  }
  if (paymentStatus) filter.paymentStatus = paymentStatus
  if (ticketStatus) filter.ticketStatus = ticketStatus
  if (search) {
    filter.$or = [
      { reference: new RegExp(search, 'i') },
      { contactName: new RegExp(search, 'i') },
      { contactEmail: new RegExp(search, 'i') },
    ]
  }

  const from = url.searchParams.get('from')
  const to = url.searchParams.get('to')
  if (from || to) {
    filter.createdAt = {
      ...(from ? { $gte: new Date(from) } : {}),
      ...(to ? { $lte: new Date(to) } : {}),
    }
  }

  const sortField = sort.startsWith('-') ? sort.slice(1) : sort
  const sortDir = sort.startsWith('-') ? -1 : 1

  const [items, total] = await Promise.all([
    Booking.find(filter)
      .sort({ [sortField]: sortDir })
      .skip((page - 1) * limit)
      .limit(limit),
    Booking.countDocuments(filter),
  ])

  return ok({
    data: items,
    pagination: { page, limit, total },
  })
}