import { z } from 'zod'
import { Types } from 'mongoose'
import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getAdminSession } from '@/lib/admin/session'
import { canManagePayments } from '@/lib/auth/permissions'
import { verifyPayment } from '@/lib/services/payments'

const schema = z.object({ notes: z.string().max(500).optional() })
type RouteContext = { params: Promise<{ id: string }> }

export async function POST(request: Request, context: RouteContext) {
  const session = await getAdminSession()
  if (!session || !canManagePayments(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()

  const { id } = await context.params
  if (!Types.ObjectId.isValid(id)) return fail('Invalid payment id', 'VALIDATION_ERROR', 422)

  const body = await request.json().catch(() => ({}))
  const parsed = schema.safeParse(body)
  if (!parsed.success) return fail('Invalid payload', 'VALIDATION_ERROR', 422)

  try {
    const booking = await verifyPayment(id, new Types.ObjectId(session.id), parsed.data.notes)
    return ok({ booking })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Verification failed'
    return fail(message, 'VERIFY_FAILED', 409)
  }
}