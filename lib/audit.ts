import { AuditLog } from '@/models/AuditLog'
import type { Types } from 'mongoose'

export async function writeAuditLog(input: {
  action: string
  actorId?: Types.ObjectId | string
  entityType: string
  entityId: string
  metadata?: Record<string, unknown>
}) {
  await AuditLog.create({
    action: input.action,
    actorId: input.actorId,
    entityType: input.entityType,
    entityId: input.entityId,
    metadata: input.metadata,
  })
}