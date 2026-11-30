export function adminBadgeClass(status: string) {
  const value = status.toUpperCase()
  if (['VERIFIED', 'ISSUED', 'APPROVED', 'CHECKED_IN', 'SENT', 'DELIVERED'].some((item) => value.includes(item))) {
    return 'admin-badge admin-badge--ok'
  }
  if (
    ['PENDING', 'SUBMITTED', 'PAYMENT_SUBMITTED', 'NOT_ISSUED', 'PARTIALLY', 'QUEUED', 'REPLACEMENT'].some((item) =>
      value.includes(item)
    )
  ) {
    return 'admin-badge admin-badge--warn'
  }
  if (['REJECTED', 'FAILED', 'CANCELLED'].some((item) => value.includes(item))) {
    return 'admin-badge admin-badge--bad'
  }
  return 'admin-badge admin-badge--neutral'
}