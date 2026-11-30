import nodemailer, { type Transporter } from 'nodemailer'
import { getEnv } from '@/config/env'

let transporter: Transporter | null = null
let verified = false

export function getMailTransporter() {
  const env = getEnv()
  if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD) {
    return null
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: env.GMAIL_USER,
        pass: env.GMAIL_APP_PASSWORD,
      },
    })
  }
  return transporter
}

export async function verifySmtpConnection() {
  const mailer = getMailTransporter()
  if (!mailer) {
    return { ok: false, error: 'GMAIL_USER or GMAIL_APP_PASSWORD is not configured' }
  }
  try {
    await mailer.verify()
    verified = true
    return { ok: true }
  } catch (error) {
    verified = false
    const message = error instanceof Error ? error.message : 'SMTP verification failed'
    return { ok: false, error: message }
  }
}

export function isSmtpVerified() {
  return verified
}

export function getSenderAddress() {
  const env = getEnv()
  const name = env.EMAIL_FROM_NAME || 'LP38AR Dinner & Awards Night 2026'
  const address = env.GMAIL_USER
  if (!address) return null
  return `"${name}" <${address}>`
}