import { Schema, model, models, type InferSchemaType, type Types } from 'mongoose'
import { PAYMENT_RECORD_STATUSES } from '@/lib/constants'

const paymentSchema = new Schema(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    storageKey: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    status: { type: String, enum: PAYMENT_RECORD_STATUSES, default: 'SUBMITTED' },
    submittedAt: { type: Date, default: Date.now },
    decisionAt: { type: Date },
    decidedBy: { type: Schema.Types.ObjectId, ref: 'Admin' },
    notes: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
)

paymentSchema.index({ bookingId: 1, isActive: 1 })
paymentSchema.index({ status: 1, submittedAt: -1 })

export type PaymentDocument = InferSchemaType<typeof paymentSchema> & { _id: Types.ObjectId }

export const Payment = models.Payment || model('Payment', paymentSchema)