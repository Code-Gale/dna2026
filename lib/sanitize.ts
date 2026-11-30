export function trimText(value: string, max = 500) {
  return value.trim().slice(0, max)
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

export function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}