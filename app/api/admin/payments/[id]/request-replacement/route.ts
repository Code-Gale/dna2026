import { z } from 'zod'
import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getAdminSession } from '@/lib/admin/session'
import { canManagePayments } from '@/lib/auth/permissions'
import { requestReplacement } from '@/lib/services/payments'
import { Types } from 'mongoose'

const schema = z.object({ notes: z.string().min(3).max(500) })
type RouteContext = { params: Promise<{ id: string }> }

export async function POST(request: Request, context: RouteContext) {
  const session = await getAdminSession()
  if (!session || !canManagePayments(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()

  const { id } = await context.params
  const body = await request.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) return fail('Notes are required', 'VALIDATION_ERROR', 422)

  try {
    const booking = await requestReplacement(id, new Types.ObjectId(session.id), parsed.data.notes)
    return ok({ booking })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Request failed'
    return fail(message, 'REPLACEMENT_FAILED', 409)
  }
}