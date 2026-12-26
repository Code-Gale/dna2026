export const TABLE_NONE_ID = 'none' as const

export const DINNER_TABLES = [
  { id: 'god-abegeth-thee', label: 'God abegeth thee' },
  { id: 'omo-daddy', label: 'Omo Daddy' },
  { id: 'jeeeeeohovahhhh', label: 'Jeeeehoooovahhhh' },
  { id: 'jesus-homeboys', label: "Jesus' Homeboys" },
  { id: 'destiny-kids', label: 'Destiny kids' },
  { id: 'fine-girls-love-jesus', label: 'Fine girls wey love Jesus' },
  { id: 'iron-breakers', label: 'Iron breakers' },
  { id: 'the-chosen', label: 'The Chosen' },
  { id: 'too-holy-to-handle', label: 'Too holy to handle' },
  { id: 'spiritfully-steezed-up', label: 'Spiritfully steezed up' },
  { id: 'jesuslulu-solulu', label: 'Jesuslulu is the solulu' },
  { id: 'clock-it-grace', label: 'Clock ittt, na grace' },
  { id: TABLE_NONE_ID, label: 'Upper Assembly' },
] as const

export type DinnerTableId = (typeof DINNER_TABLES)[number]['id']

const TABLE_IDS = new Set<string>(DINNER_TABLES.map((table) => table.id))

export function isDinnerTableId(value: string): value is DinnerTableId {
  return TABLE_IDS.has(value)
}

export function dinnerTableLabel(id: string) {
  return DINNER_TABLES.find((table) => table.id === id)?.label ?? id
}

export const DINNER_TABLE_ID_VALUES = DINNER_TABLES.map((table) => table.id) as [DinnerTableId, ...DinnerTableId[]]

export const DINNER_TABLE_CAPACITY = 10

/** `null` means no seat limit (Upper Assembly / committee). */
export function dinnerTableSeatCap(tableId: string): number | null {
  if (tableId === TABLE_NONE_ID) return null
  return DINNER_TABLE_CAPACITY
}

export function tableSelectableForGuest(
  occupancy: Record<string, number>,
  attendeeTables: string[],
  guestIndex: number,
  tableId: string
) {
  const cap = dinnerTableSeatCap(tableId)
  if (cap === null) return true

  const currentChoice = attendeeTables[guestIndex]
  if (currentChoice === tableId) return true

  const othersOnTable = attendeeTables.filter((id, index) => index !== guestIndex && id === tableId).length
  const taken = occupancy[tableId] ?? 0
  return taken + othersOnTable < cap
}