import { Attendee } from '@/models/Attendee'
import { Booking } from '@/models/Booking'
import { Ticket } from '@/models/Ticket'
import type { PipelineStage } from 'mongoose'
import {
  DINNER_TABLES,
  dinnerTableLabel,
  dinnerTableSeatCap,
  type DinnerTableId,
} from '@/lib/tables'

export { DINNER_TABLE_CAPACITY } from '@/lib/tables'

const SEATED_TICKET_STATUSES = ['ISSUED', 'CHECKED_IN'] as const

/** Only verified payments with an issued ticket count toward table caps and sold-out status. */
function seatedAttendeeStages(tableId?: string): PipelineStage[] {
  return [
    { $match: { table: { $exists: true, $ne: '' }, ...(tableId ? { table: tableId } : {}) } },
    {
      $lookup: {
        from: Booking.collection.name,
        localField: 'bookingId',
        foreignField: '_id',
        as: 'booking',
      },
    },
    { $unwind: '$booking' },
    { $match: { 'booking.paymentStatus': 'VERIFIED' } },
    {
      $lookup: {
        from: Ticket.collection.name,
        localField: '_id',
        foreignField: 'attendeeId',
        as: 'ticket',
      },
    },
    { $unwind: '$ticket' },
    { $match: { 'ticket.status': { $in: [...SEATED_TICKET_STATUSES] } } },
  ]
}

export async function getTableOccupancy() {
  const rows = await Attendee.aggregate<{ _id: string; count: number }>([
    ...seatedAttendeeStages(),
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

const TABLE_SORT_ORDER = new Map<string, number>(DINNER_TABLES.map((table, index) => [table.id, index]))

export async function listSeatedAttendees(options: {
  table?: string
  search?: string
  sort: 'table' | 'name'
  page: number
  limit: number
}) {
  const search = options.search?.trim()
  const pipeline: PipelineStage[] = [
    ...seatedAttendeeStages(options.table),
    ...(search
      ? [
          {
            $match: {
              $or: [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }],
            },
          },
        ]
      : []),
    {
      $project: {
        name: 1,
        email: 1,
        table: 1,
        bookingId: 1,
        createdAt: 1,
        bookingReference: '$booking.reference',
        paymentStatus: '$booking.paymentStatus',
        ticketStatus: '$booking.ticketStatus',
      },
    },
  ]

  type Row = {
    _id: typeof Attendee.prototype._id
    name: string
    email: string
    table: string
    bookingId: typeof Attendee.prototype.bookingId
    createdAt: Date
    bookingReference: string
    paymentStatus: string
    ticketStatus: string
  }

  let rows = await Attendee.aggregate<Row>(pipeline)

  if (options.sort === 'table') {
    rows = rows.sort((a, b) => {
      const orderA = TABLE_SORT_ORDER.get(a.table) ?? 999
      const orderB = TABLE_SORT_ORDER.get(b.table) ?? 999
      if (orderA !== orderB) return orderA - orderB
      return a.name.localeCompare(b.name)
    })
  } else {
    rows = rows.sort((a, b) => a.name.localeCompare(b.name))
  }

  const total = rows.length
  const pageItems = rows.slice((options.page - 1) * options.limit, options.page * options.limit)

  return {
    total,
    data: pageItems.map((row) => ({
      _id: row._id.toString(),
      name: row.name,
      email: row.email,
      table: row.table,
      tableLabel: dinnerTableLabel(row.table),
      bookingId: row.bookingId.toString(),
      bookingReference: row.bookingReference,
      paymentStatus: row.paymentStatus,
      ticketStatus: row.ticketStatus,
      createdAt: row.createdAt,
    })),
  }
}

export async function getAttendeesForTable(tableId: string) {
  const rows = await Attendee.aggregate<{
    _id: typeof Attendee.prototype._id
    name: string
    email: string
    phone: string
    church: string
    table: string
    bookingId: typeof Attendee.prototype.bookingId
    createdAt: Date
    booking: { reference: string; paymentStatus: string; ticketStatus: string }
  }>([
    ...seatedAttendeeStages(tableId),
    {
      $project: {
        name: 1,
        email: 1,
        phone: 1,
        church: 1,
        table: 1,
        bookingId: 1,
        createdAt: 1,
        booking: {
          reference: '$booking.reference',
          paymentStatus: '$booking.paymentStatus',
          ticketStatus: '$booking.ticketStatus',
        },
      },
    },
    { $sort: { name: 1 } },
  ])

  return rows.map((row) => ({
    _id: row._id.toString(),
    name: row.name,
    email: row.email,
    phone: row.phone,
    church: row.church,
    table: row.table,
    bookingId: row.bookingId.toString(),
    bookingReference: row.booking.reference,
    paymentStatus: row.booking.paymentStatus,
    ticketStatus: row.booking.ticketStatus,
    createdAt: row.createdAt,
  }))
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