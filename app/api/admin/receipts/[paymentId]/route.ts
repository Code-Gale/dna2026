import { Types } from 'mongoose'
import { fail } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getAdminSession } from '@/lib/admin/session'
import { canManagePayments } from '@/lib/auth/permissions'
import { Payment } from '@/models/Payment'
import { getPrivateObjectSignedUrl } from '@/lib/storage'
import { NextResponse } from 'next/server'

type RouteContext = { params: Promise<{ paymentId: string }> }

export async function GET(_request: Request, context: RouteContext) {
  const session = await getAdminSession()
  if (!session || !canManagePayments(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()
  const { paymentId } = await context.params
  if (!Types.ObjectId.isValid(paymentId)) return fail('Invalid payment id', 'VALIDATION_ERROR', 422)

  const payment = await Payment.findById(paymentId)
  if (!payment) return fail('Payment not found', 'NOT_FOUND', 404)

  const url = await getPrivateObjectSignedUrl(payment.storageKey, 600)
  return NextResponse.redirect(url)
}