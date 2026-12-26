import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getAdminSession } from '@/lib/admin/session'
import { listSeatedAttendees } from '@/lib/services/table-capacity'
import { Attendee } from '@/models/Attendee'
import { Booking } from '@/models/Booking'
import { DINNER_TABLES, dinnerTableLabel, isDinnerTableId } from '@/lib/tables'

const TABLE_SORT_ORDER = new Map(DINNER_TABLES.map((table, index) => [table.id, index]))

export async function GET(request: Request) {
  const session = await getAdminSession()
  if (!session) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()

  const url = new URL(request.url)
  const page = Math.max(1, Number(url.searchParams.get('page') || 1))
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit') || 20)))
  const table = url.searchParams.get('table')?.trim()
  const search = url.searchParams.get('q')?.trim()
  const sort = url.searchParams.get('sort') || 'table'
  const seatedOnly = url.searchParams.get('seatedOnly') !== 'false'

  if (table && !isDinnerTableId(table)) {
    return fail('Invalid table filter', 'VALIDATION_ERROR', 422)
  }

  if (seatedOnly) {
    const guestSort = sort === 'name' ? 'name' : 'table'
    const result = await listSeatedAttendees({
      table,
      search,
      sort: guestSort,
      page,
      limit,
    })
    return ok({
      data: result.data,
      pagination: { page, limit, total: result.total },
      seatedOnly: true,
    })
  }

  const filter: Record<string, unknown> = { table: { $exists: true, $ne: '' } }
  if (table) filter.table = table
  if (search) {
    filter.$or = [{ name: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }]
  }

  const total = await Attendee.countDocuments(filter)
  let attendees = await Attendee.find(filter).sort({ createdAt: -1 })

  if (sort === 'table') {
    attendees = attendees.sort((a, b) => {
      const orderA = TABLE_SORT_ORDER.get(a.table) ?? 999
      const orderB = TABLE_SORT_ORDER.get(b.table) ?? 999
      if (orderA !== orderB) return orderA - orderB
      return a.name.localeCompare(b.name)
    })
  } else if (sort === 'name') {
    attendees = attendees.sort((a, b) => a.name.localeCompare(b.name))
  }

  const pageItems = attendees.slice((page - 1) * limit, page * limit)
  const bookingIds = [...new Set(pageItems.map((a) => a.bookingId.toString()))]
  const bookings = await Booking.find({ _id: { $in: bookingIds } })
  const bookingMap = new Map(bookings.map((b) => [b._id.toString(), b]))

  const data = pageItems.map((attendee) => {
    const booking = bookingMap.get(attendee.bookingId.toString())
    return {
      _id: attendee._id.toString(),
      name: attendee.name,
      email: attendee.email,
      table: attendee.table,
      tableLabel: dinnerTableLabel(attendee.table),
      bookingId: attendee.bookingId.toString(),
      bookingReference: booking?.reference ?? '—',
      paymentStatus: booking?.paymentStatus ?? '—',
      ticketStatus: booking?.ticketStatus ?? '—',
      createdAt: attendee.createdAt,
    }
  })

  return ok({
    data,
    pagination: { page, limit, total },
    seatedOnly: false,
  })
}