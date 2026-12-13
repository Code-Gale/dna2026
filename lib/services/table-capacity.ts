import { Attendee } from '@/models/Attendee'
import { DINNER_TABLES, DINNER_TABLE_CAPACITY, dinnerTableLabel, type DinnerTableId } from '@/lib/tables'

export { DINNER_TABLE_CAPACITY }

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
    const remaining = Math.max(0, DINNER_TABLE_CAPACITY - taken)
    return {
      id: table.id,
      label: table.label,
      taken,
      capacity: DINNER_TABLE_CAPACITY,
      available: remaining > 0,
      remaining,
    }
  })
}

export function canAssignTableSeats(
  occupancy: Record<string, number>,
  attendees: { table: string }[],
  cap = DINNER_TABLE_CAPACITY
) {
  const additions = new Map<string, number>()
  for (const attendee of attendees) {
    additions.set(attendee.table, (additions.get(attendee.table) ?? 0) + 1)
  }

  for (const [tableId, adding] of additions) {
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
    throw new Error(`${result.label} is full (max ${DINNER_TABLE_CAPACITY} guests). Please choose another table.`)
  }
}
