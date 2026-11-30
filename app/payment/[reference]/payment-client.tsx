'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Copy, Upload } from 'lucide-react'

const naira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`

type BookingPayload = {
  booking: {
    reference: string
    contactName: string
    contactEmail: string
    attendeeCount: number
    unitPrice: number
    totalAmount: number
    pricingTier: string
    paymentStatus: string
  }
  bank: {
    bankName: string
    accountName: string
    accountNumber: string
    demoNotice: string
    paymentInstructions: string
  }
}

export function PaymentClient({
  reference,
  email,
  token,
}: {
  reference: string
  email: string
  token?: string
}) {
  const [data, setData] = useState<BookingPayload | null>(null)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [notice, setNotice] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const load = async () => {
      const response = await fetch('/api/bookings/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference, email, token }),
      })
      const payload = await response.json()
      if (!payload.success) {
        setError(payload.error?.message || 'Unable to load booking.')
        return
      }
      setData(payload.data)
    }
    load()
  }, [reference, email, token])

  const copyAccount = async () => {
    if (!data) return
    await navigator.clipboard.writeText(data.bank.accountNumber)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const uploadReceipt = async (file: File) => {
    setUploading(true)
    setNotice('')
    const form = new FormData()
    form.set('email', email)
    if (token) form.set('token', token)
    form.set('receipt', file)
    const response = await fetch(`/api/bookings/${reference}/receipt`, { method: 'POST', body: form })
    const payload = await response.json()
    setUploading(false)
    if (!payload.success) {
      setNotice(payload.error?.message || 'Upload failed.')
      return
    }
    setNotice('Receipt uploaded successfully. Our team will review your payment.')
    if (data) {
      setData({
        ...data,
        booking: { ...data.booking, paymentStatus: 'PAYMENT_SUBMITTED' },
      })
    }
  }

  if (error) {
    return (
      <main className="payment-page">
        <section className="payment-card"><p className="form-notice">{error}</p><Link href="/" className="inline-link"><ArrowLeft size={14} /> Return home</Link></section>
      </main>
    )
  }

  if (!data) {
    return <main className="payment-page"><section className="payment-card"><p className="form-intro">Loading your booking…</p></section></main>
  }

  return (
    <main className="payment-page">
      <section className="payment-card">
        <Link href="/" className="inline-link payment-back"><ArrowLeft size={14} /> Back to event home</Link>
        <p className="eyebrow">PAYMENT INSTRUCTIONS</p>
        <h1>Complete your<br /><i>booking.</i></h1>
        <div className="payment-grid">
          <div>
            <div className="review-line"><span>Booking reference</span><strong>{data.booking.reference}</strong></div>
            <div className="review-line"><span>Booking contact</span><strong>{data.booking.contactName}</strong></div>
            <div className="review-line"><span>Attendees</span><strong>{data.booking.attendeeCount}</strong></div>
            <div className="review-line"><span>Ticket tier</span><strong>{data.booking.pricingTier === 'EARLY_BIRD' ? 'Early bird' : 'Regular'} · {naira(data.booking.unitPrice)}</strong></div>
            <div className="review-total"><span>Amount payable</span><strong>{naira(data.booking.totalAmount)}</strong></div>
            <p className="payment-status">Payment status: <b>{data.booking.paymentStatus.replaceAll('_', ' ')}</b></p>
          </div>
          <div className="payment-bank">
            {data.bank.demoNotice && <p className="demo-notice">{data.bank.demoNotice}</p>}
            <div className="review-line"><span>Bank</span><strong>{data.bank.bankName}</strong></div>
            <div className="review-line"><span>Account name</span><strong>{data.bank.accountName}</strong></div>
            <div className="review-line account-row"><span>Account number</span><strong>{data.bank.accountNumber} <button type="button" className="copy-button" onClick={copyAccount}><Copy size={14} /> {copied ? 'Copied' : 'Copy'}</button></strong></div>
            <p className="payment-copy">{data.bank.paymentInstructions}</p>
          </div>
        </div>
        <label className="upload-panel">
          <span><Upload size={16} /> Upload transfer receipt (PNG, JPG, WEBP)</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={uploading || !['PENDING', 'REJECTED', 'REPLACEMENT_REQUESTED'].includes(data.booking.paymentStatus)}
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) uploadReceipt(file)
            }}
          />
        </label>
        {notice && <p className="form-notice" role="status">{notice}</p>}
      </section>
    </main>
  )
}