import { Schema, model, models, type InferSchemaType } from 'mongoose'

const eventSettingsSchema = new Schema(
  {
    key: { type: String, default: 'global', unique: true },
    eventName: { type: String, required: true },
    theme: { type: String, required: true },
    eventDate: { type: Date, required: true },
    venue: { type: String, required: true },
    venueAddress: { type: String, required: true },
    contactPhone: { type: String, required: true },
    redCarpetTime: { type: String, required: true },
    mainEventTime: { type: String, required: true },
    dressCode: { type: String, required: true },
    earlyBirdPrice: { type: Number, required: true },
    regularPrice: { type: Number, required: true },
    earlyBirdDeadline: { type: Date, required: true },
    ticketSalesOpen: { type: Boolean, default: false },
    bankName: { type: String, required: true },
    accountName: { type: String, required: true },
    accountNumber: { type: String, required: true },
    bankDemoNotice: { type: String, default: '' },
    paymentInstructions: { type: String, required: true },
    emailSenderName: { type: String, required: true },
    emailSenderEmail: { type: String, required: true },
    notifyOnRegistration: { type: Boolean, default: true },
    notifyOnVerification: { type: Boolean, default: true },
    committeeNonePasswordHash: { type: String, select: false },
  },
  { timestamps: true }
)

export type EventSettingsDocument = InferSchemaType<typeof eventSettingsSchema>

export const EventSettings = models.EventSettings || model('EventSettings', eventSettingsSchema)