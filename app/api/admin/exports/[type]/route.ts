import { fail } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getAdminSession } from '@/lib/admin/session'
import { canExport } from '@/lib/auth/permissions'
import { buildWorkbook } from '@/lib/admin/export'

const allowed = new Set([
  'bookings',
  'attendees',
  'payments-verified',
  'payments-pending',
  'payments-rejected',
  'tickets',
  'checkins',
  'revenue',
])

type RouteContext = { params: Promise<{ type: string }> }

export async function GET(_request: Request, context: RouteContext) {
  const session = await getAdminSession()
  if (!session || !canExport(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()

  const { type } = await context.params
  if (!allowed.has(type)) return fail('Invalid export type', 'VALIDATION_ERROR', 422)

  const workbook = await buildWorkbook(type)
  const buffer = await workbook.xlsx.writeBuffer()

  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="dna-2026-${type}.xlsx"`,
    },
  })
}