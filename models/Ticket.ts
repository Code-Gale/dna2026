import { Schema, model, models, type InferSchemaType, type Types } from 'mongoose'
import { TICKET_STATUSES } from '@/lib/constants'

const ticketSchema = new Schema(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    attendeeId: { type: Schema.Types.ObjectId, ref: 'Attendee', required: true, unique: true },
    ticketId: { type: String, required: true, unique: true, uppercase: true },
    qrTokenHash: { type: String, required: true },
    pdfStorageKey: { type: String },
    status: { type: String, enum: TICKET_STATUSES, default: 'NOT_ISSUED' },
    issuedAt: { type: Date },
    issuedBy: { type: Schema.Types.ObjectId, ref: 'Admin' },
    checkedInAt: { type: Date },
    checkedInBy: { type: Schema.Types.ObjectId, ref: 'Admin' },
    emailSentAt: { type: Date },
    emailStatus: { type: String, default: 'PENDING' },
    issuanceLocked: { type: Boolean, default: false },
  },
  { timestamps: true }
)

ticketSchema.index({ ticketId: 1 }, { unique: true })
ticketSchema.index({ attendeeId: 1 }, { unique: true })
ticketSchema.index({ qrTokenHash: 1 })

export type TicketDocument = InferSchemaType<typeof ticketSchema> & { _id: Types.ObjectId }

export const Ticket = models.Ticket || model('Ticket', ticketSchema)