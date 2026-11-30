export const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'CHECK_IN_STAFF'] as const
export type AdminRole = (typeof ADMIN_ROLES)[number]

export const PAYMENT_STATUSES = [
  'PENDING',
  'PAYMENT_SUBMITTED',
  'VERIFIED',
  'REJECTED',
  'REPLACEMENT_REQUESTED',
] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export const TICKET_STATUSES = ['NOT_ISSUED', 'ISSUED', 'CHECKED_IN'] as const
export type TicketStatus = (typeof TICKET_STATUSES)[number]

export const BOOKING_TICKET_STATUSES = ['NOT_ISSUED', 'ISSUED', 'PARTIALLY_ISSUED'] as const
export type BookingTicketStatus = (typeof BOOKING_TICKET_STATUSES)[number]

export const PRICING_TIERS = ['EARLY_BIRD', 'REGULAR'] as const
export type PricingTier = (typeof PRICING_TIERS)[number]

export const PAYMENT_RECORD_STATUSES = [
  'SUBMITTED',
  'SUPERSEDED',
  'APPROVED',
  'REJECTED',
] as const
export type PaymentRecordStatus = (typeof PAYMENT_RECORD_STATUSES)[number]

export const EMAIL_TYPES = [
  'REGISTRATION_RECEIPT',
  'PAYMENT_VERIFIED',
  'PAYMENT_REJECTED',
  'REPLACEMENT_REQUESTED',
  'TICKET_INDIVIDUAL',
  'TICKET_SUMMARY',
] as const
export type EmailType = (typeof EMAIL_TYPES)[number]

export const EMAIL_DELIVERY_STATUSES = ['QUEUED', 'SENT', 'FAILED', 'DELIVERED'] as const
export type EmailDeliveryStatus = (typeof EMAIL_DELIVERY_STATUSES)[number]

export const ALLOWED_RECEIPT_MIME = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
] as const

export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024

export const LAGOS_TIMEZONE = 'Africa/Lagos'