import { Schema, model, models, type InferSchemaType, type Types } from 'mongoose'

const auditLogSchema = new Schema(
  {
    action: { type: String, required: true, index: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'Admin' },
    entityType: { type: String, required: true },
    entityId: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
)

auditLogSchema.index({ createdAt: -1 })

export type AuditLogDocument = InferSchemaType<typeof auditLogSchema> & { _id: Types.ObjectId }

export const AuditLog = models.AuditLog || model('AuditLog', auditLogSchema)