import { LAGOS_TIMEZONE, type PricingTier } from '@/lib/constants'
import type { EventSettingsDocument } from '@/models/EventSettings'

export function lagosDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: LAGOS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const year = parts.find((part) => part.type === 'year')?.value
  const month = parts.find((part) => part.type === 'month')?.value
  const day = parts.find((part) => part.type === 'day')?.value
  return `${year}-${month}-${day}`
}

export function resolvePricing(settings: Pick<EventSettingsDocument, 'earlyBirdPrice' | 'regularPrice' | 'earlyBirdDeadline'>) {
  const deadlineDate = lagosDateString(settings.earlyBirdDeadline)
  const today = lagosDateString()
  const isEarlyBird = today <= deadlineDate
  const tier: PricingTier = isEarlyBird ? 'EARLY_BIRD' : 'REGULAR'
  const unitPrice = isEarlyBird ? settings.earlyBirdPrice : settings.regularPrice
  return { tier, unitPrice }
}

export function calculateTotal(unitPrice: number, attendeeCount: number) {
  return unitPrice * attendeeCount
}