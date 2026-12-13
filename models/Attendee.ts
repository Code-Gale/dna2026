import { Schema, model, models, type InferSchemaType, type Types } from 'mongoose'

const attendeeSchema = new Schema(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    church: { type: String, required: true, trim: true },
    table: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
)

attendeeSchema.index({ bookingId: 1 })

export type AttendeeDocument = InferSchemaType<typeof attendeeSchema> & { _id: Types.ObjectId }

export const Attendee = models.Attendee || model('Attendee', attendeeSchema)