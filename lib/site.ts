export function getSiteUrl() {
  const fromEnv = process.env.AUTH_URL || process.env.NEXT_PUBLIC_SITE_URL
  if (fromEnv) {
    try {
      return new URL(fromEnv)
    } catch {
      return new URL('https://dna.bcthq.com')
    }
  }
  return new URL('https://dna.bcthq.com')
}