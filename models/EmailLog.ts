import { Schema, model, models, type InferSchemaType, type Types } from 'mongoose'
import { EMAIL_DELIVERY_STATUSES, EMAIL_TYPES } from '@/lib/constants'

const emailLogSchema = new Schema(
  {
    recipient: { type: String, required: true, lowercase: true },
    type: { type: String, enum: EMAIL_TYPES, required: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking' },
    attendeeId: { type: Schema.Types.ObjectId, ref: 'Attendee' },
    status: { type: String, enum: EMAIL_DELIVERY_STATUSES, default: 'QUEUED' },
    subject: { type: String },
    html: { type: String },
    hasAttachments: { type: Boolean, default: false },
    providerId: { type: String },
    error: { type: String },
    retryCount: { type: Number, default: 0 },
    sentAt: { type: Date },
  },
  { timestamps: true }
)

emailLogSchema.index({ bookingId: 1, type: 1 })
emailLogSchema.index({ createdAt: -1 })

export type EmailLogDocument = InferSchemaType<typeof emailLogSchema> & { _id: Types.ObjectId }

export const EmailLog = models.EmailLog || model('EmailLog', emailLogSchema)