import crypto from 'crypto'

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generateBookingReference() {
  const bytes = crypto.randomBytes(6)
  let code = 'LP38-'
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[bytes[i] % alphabet.length]
  }
  return code
}

export function generateTicketId() {
  const bytes = crypto.randomBytes(8)
  let code = 'TKT-'
  for (let i = 0; i < 8; i += 1) {
    code += alphabet[bytes[i] % alphabet.length]
  }
  return code
}

export function generateQrToken() {
  return crypto.randomBytes(32).toString('base64url')
}

export function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex')
}