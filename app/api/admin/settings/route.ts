import { z } from 'zod'
import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getAdminSession } from '@/lib/admin/session'
import { canManageSettings } from '@/lib/auth/permissions'
import { getEventSettings } from '@/lib/settings'
import { EventSettings } from '@/models/EventSettings'
import { writeAuditLog } from '@/lib/audit'
import { Types } from 'mongoose'

const updateSchema = z.object({
  eventName: z.string().min(3),
  theme: z.string().min(2),
  eventDate: z.string(),
  venue: z.string().min(2),
  venueAddress: z.string().min(5),
  contactPhone: z.string().min(7),
  redCarpetTime: z.string().min(2),
  mainEventTime: z.string().min(2),
  dressCode: z.string().min(2),
  earlyBirdPrice: z.number().positive(),
  regularPrice: z.number().positive(),
  earlyBirdDeadline: z.string(),
  ticketSalesOpen: z.boolean(),
  bankName: z.string().min(2),
  accountName: z.string().min(2),
  accountNumber: z.string().min(6),
  bankDemoNotice: z.string().optional(),
  paymentInstructions: z.string().min(10),
  emailSenderName: z.string().min(2),
  emailSenderEmail: z.string().email(),
  notifyOnRegistration: z.boolean(),
  notifyOnVerification: z.boolean(),
})

export async function GET() {
  const session = await getAdminSession()
  if (!session || !canManageSettings(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()
  const settings = await getEventSettings()
  return ok(settings)
}

export async function PATCH(request: Request) {
  const session = await getAdminSession()
  if (!session || !canManageSettings(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()

  const body = await request.json()
  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) return fail('Invalid settings payload', 'VALIDATION_ERROR', 422)

  const updated = await EventSettings.findOneAndUpdate(
    { key: 'global' },
    {
      ...parsed.data,
      eventDate: new Date(parsed.data.eventDate),
      earlyBirdDeadline: new Date(parsed.data.earlyBirdDeadline),
    },
    { new: true, upsert: true }
  )

  await writeAuditLog({
    action: 'SETTINGS_UPDATED',
    actorId: new Types.ObjectId(session.id),
    entityType: 'EventSettings',
    entityId: 'global',
  })

  return ok(updated)
}