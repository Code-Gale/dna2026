import { z } from 'zod'
import { fail, ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { getAdminSession } from '@/lib/admin/session'
import { canManageSettings } from '@/lib/auth/permissions'
import { getEventSettings } from '@/lib/settings'
import { EventSettings } from '@/models/EventSettings'
import { writeAuditLog } from '@/lib/audit'
import { setCommitteeNonePassword } from '@/lib/committee-none'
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
  committeeNonePassword: z.string().min(4).max(120).optional(),
})

export async function GET() {
  const session = await getAdminSession()
  if (!session || !canManageSettings(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()
  const settings = (await getEventSettings()).toObject()
  const configured = await import('@/lib/committee-none').then((m) => m.committeeNonePasswordConfigured())
  const { committeeNonePasswordHash: _hash, ...safe } = settings as typeof settings & {
    committeeNonePasswordHash?: string
  }
  return ok({ ...safe, committeeNonePasswordConfigured: configured })
}

export async function PATCH(request: Request) {
  const session = await getAdminSession()
  if (!session || !canManageSettings(session.role)) return fail('Unauthorized', 'UNAUTHORIZED', 401)
  await getDbReady()

  const body = await request.json()
  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) return fail('Invalid settings payload', 'VALIDATION_ERROR', 422)

  const { committeeNonePassword, ...settingsPayload } = parsed.data
  const updated = await EventSettings.findOneAndUpdate(
    { key: 'global' },
    {
      ...settingsPayload,
      eventDate: new Date(settingsPayload.eventDate),
      earlyBirdDeadline: new Date(settingsPayload.earlyBirdDeadline),
    },
    { new: true, upsert: true }
  )

  if (committeeNonePassword) {
    await setCommitteeNonePassword(committeeNonePassword)
  }

  await writeAuditLog({
    action: 'SETTINGS_UPDATED',
    actorId: new Types.ObjectId(session.id),
    entityType: 'EventSettings',
    entityId: 'global',
  })

  const configured = await import('@/lib/committee-none').then((m) => m.committeeNonePasswordConfigured())
  const plain = updated.toObject()
  const { committeeNonePasswordHash: _hash, ...safe } = plain as typeof plain & {
    committeeNonePasswordHash?: string
  }
  return ok({ ...safe, committeeNonePasswordConfigured: configured })
}