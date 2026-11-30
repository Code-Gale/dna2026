import { Schema, model, models, type InferSchemaType, type Types } from 'mongoose'
import { BOOKING_TICKET_STATUSES, PAYMENT_STATUSES, PRICING_TIERS } from '@/lib/constants'

const bookingSchema = new Schema(
  {
    reference: { type: String, required: true, unique: true, uppercase: true, trim: true },
    contactName: { type: String, required: true, trim: true },
    contactEmail: { type: String, required: true, lowercase: true, trim: true },
    contactPhone: { type: String, required: true, trim: true },
    unitPrice: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    attendeeCount: { type: Number, required: true, min: 1 },
    pricingTier: { type: String, enum: PRICING_TIERS, required: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'PENDING' },
    ticketStatus: { type: String, enum: BOOKING_TICKET_STATUSES, default: 'NOT_ISSUED' },
    activePaymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
    idempotencyKey: { type: String, index: true },
    verificationTokenHash: { type: String },
    ticketsIssuedAt: { type: Date },
    ticketsIssuedBy: { type: Schema.Types.ObjectId, ref: 'Admin' },
    ticketIssuanceInProgress: { type: Boolean, default: false },
  },
  { timestamps: true }
)

bookingSchema.index({ reference: 1 }, { unique: true })
bookingSchema.index({ contactEmail: 1, createdAt: -1 })
bookingSchema.index({ paymentStatus: 1, createdAt: -1 })
bookingSchema.index({ ticketStatus: 1 })

export type BookingDocument = InferSchemaType<typeof bookingSchema> & { _id: Types.ObjectId }

export const Booking = models.Booking || model('Booking', bookingSchema)