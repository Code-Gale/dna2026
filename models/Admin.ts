import { Schema, model, models, type InferSchemaType } from 'mongoose'
import { ADMIN_ROLES } from '@/lib/constants'

const adminSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ADMIN_ROLES, required: true },
    active: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
)

adminSchema.index({ email: 1 }, { unique: true })

export type AdminDocument = InferSchemaType<typeof adminSchema> & { _id: Schema.Types.ObjectId }

export const Admin = models.Admin || model('Admin', adminSchema)