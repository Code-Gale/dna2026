import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getAdminSession } from '@/lib/admin/session'
import { getAdminTableSummary, getAttendeesForTable } from '@/lib/services/table-capacity'
import { isDinnerTableId } from '@/lib/tables'

export async function GET(request: Request) {
  const session = await getAdminSession()
  if (!session) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()

  const tableId = new URL(request.url).searchParams.get('table')?.trim()
  const summary = await getAdminTableSummary()

  if (!tableId) {
    return ok({ summary })
  }

  if (!isDinnerTableId(tableId)) {
    return fail('Invalid table id', 'VALIDATION_ERROR', 422)
  }

  const attendees = await getAttendeesForTable(tableId)
  return ok({ summary, table: tableId, attendees })
}