import { ok } from '@/lib/api'
import { getDbReady } from '@/lib/db'
import { ticketSalesAreOpen } from '@/lib/registration-sales'
import { getEventSettings } from '@/lib/settings'
import { resolvePricing } from '@/lib/pricing'

const fallbackPricing = {
  tier: 'EARLY_BIRD' as const,
  unitPrice: 6000,
  earlyBirdPrice: 6000,
  regularPrice: 7000,
  earlyBirdDeadline: '2026-12-19T22:59:59.000Z',
  ticketSalesOpen: false,
}

export async function GET() {
  try {
    await getDbReady()
    const settings = await getEventSettings()
    const pricing = resolvePricing(settings)
    return ok({
      tier: pricing.tier,
      unitPrice: pricing.unitPrice,
      earlyBirdPrice: settings.earlyBirdPrice,
      regularPrice: settings.regularPrice,
      earlyBirdDeadline: settings.earlyBirdDeadline,
      ticketSalesOpen: ticketSalesAreOpen(settings),
    })
  } catch {
    return ok(fallbackPricing)
  }
}