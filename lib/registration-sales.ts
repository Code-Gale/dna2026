export const REGISTRATION_CLOSED_MESSAGE =
  'Registration for Lagos Province 38 Teenagers Dinner & Awards Night 2026 has closed. Thank you for your interest — we look forward to celebrating with everyone who already secured a place.'

export const REGISTRATION_CLOSED_CODE = 'REGISTRATION_CLOSED' as const

/** Honors Admin settings; set REGISTRATION_CLOSED=1 in production to close without a DB edit. */
export function ticketSalesAreOpen(settings: { ticketSalesOpen?: boolean }) {
  const forced =
    process.env.REGISTRATION_CLOSED === '1' ||
    process.env.REGISTRATION_CLOSED === 'true'
  if (forced) return false
  return Boolean(settings.ticketSalesOpen)
}