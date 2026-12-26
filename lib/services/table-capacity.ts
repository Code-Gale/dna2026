import { Attendee } from '@/models/Attendee'
import { Booking } from '@/models/Booking'
import {
  DINNER_TABLES,
  dinnerTableLabel,
  dinnerTableSeatCap,
  type DinnerTableId,
} from '@/lib/tables'

export { DINNER_TABLE_CAPACITY } from '@/lib/tables'

export async function getTableOccupancy() {
  const rows = await Attendee.aggregate<{ _id: string; count: number }>([
    { $match: { table: { $exists: true, $ne: '' } } },
    { $group: { _id: '$table', count: { $sum: 1 } } },
  ])

  const occupancy: Record<string, number> = {}
  for (const row of rows) {
    occupancy[row._id] = row.count
  }
  return occupancy
}

export async function getPublicTableAvailability() {
  const occupancy = await getTableOccupancy()
  return DINNER_TABLES.map((table) => {
    const taken = occupancy[table.id] ?? 0
    const cap = dinnerTableSeatCap(table.id)
    const remaining = cap === null ? null : Math.max(0, cap - taken)
    return {
      id: table.id,
      label: table.label,
      taken,
      capacity: cap,
      available: cap === null || (remaining ?? 0) > 0,
      remaining,
    }
  })
}

export async function getAdminTableSummary() {
  const occupancy = await getTableOccupancy()
  return DINNER_TABLES.map((table) => {
    const taken = occupancy[table.id] ?? 0
    const cap = dinnerTableSeatCap(table.id)
    const remaining = cap === null ? null : Math.max(0, cap - taken)
    const soldOut = cap !== null && remaining === 0
    return {
      id: table.id,
      label: table.label,
      taken,
      capacity: cap,
      remaining,
      soldOut,
      unlimited: cap === null,
    }
  })
}

export async function getAttendeesForTable(tableId: string) {
  const attendees = await Attendee.find({ table: tableId }).sort({ name: 1 })
  const bookingIds = [...new Set(attendees.map((a) => a.bookingId.toString()))]
  const bookings = await Booking.find({ _id: { $in: bookingIds } })
  const bookingMap = new Map(bookings.map((b) => [b._id.toString(), b]))

  return attendees.map((attendee) => {
    const booking = bookingMap.get(attendee.bookingId.toString())
    return {
      _id: attendee._id.toString(),
      name: attendee.name,
      email: attendee.email,
      phone: attendee.phone,
      church: attendee.church,
      table: attendee.table,
      bookingId: attendee.bookingId.toString(),
      bookingReference: booking?.reference ?? '—',
      paymentStatus: booking?.paymentStatus ?? '—',
      ticketStatus: booking?.ticketStatus ?? '—',
      createdAt: attendee.createdAt,
    }
  })
}

export function canAssignTableSeats(occupancy: Record<string, number>, attendees: { table: string }[]) {
  const additions = new Map<string, number>()
  for (const attendee of attendees) {
    additions.set(attendee.table, (additions.get(attendee.table) ?? 0) + 1)
  }

  for (const [tableId, adding] of additions) {
    const cap = dinnerTableSeatCap(tableId)
    if (cap === null) continue
    const current = occupancy[tableId] ?? 0
    if (current + adding > cap) {
      return { ok: false as const, tableId: tableId as DinnerTableId, label: dinnerTableLabel(tableId) }
    }
  }

  return { ok: true as const }
}

export async function assertTableCapacityForRegistration(attendees: { table: string }[]) {
  const occupancy = await getTableOccupancy()
  const result = canAssignTableSeats(occupancy, attendees)
  if (!result.ok) {
    const cap = dinnerTableSeatCap(result.tableId)
    throw new Error(`${result.label} is full (max ${cap} guests). Please choose another table.`)
  }
}