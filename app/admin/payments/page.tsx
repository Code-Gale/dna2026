'use client'

import { useEffect, useState } from 'react'

const naira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`

type PaymentRow = {
  payment: { _id: string; submittedAt: string }
  booking: { _id: string; reference: string; contactName: string; totalAmount: number; attendeeCount: number } | null
}

export default function AdminPaymentsPage() {
  const [rows, setRows] = useState<PaymentRow[]>([])
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')

  const load = async () => {
    const response = await fetch('/api/admin/payments')
    const payload = await response.json()
    if (payload.success) setRows(payload.data.data)
  }

  useEffect(() => {
    load()
  }, [])

  const action = async (paymentId: string, path: string) => {
    const response = await fetch(`/api/admin/payments/${paymentId}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes: notes[paymentId] || '' }),
    })
    const payload = await response.json()
    setMessage(payload.success ? 'Action completed.' : payload.error?.message || 'Action failed.')
    load()
  }

  return (
    <div>
      <div className="admin-top"><h1>Payment verification</h1></div>
      {message && <p className="check-in-status ok">{message}</p>}
      {rows.map(({ payment, booking }) => booking && (
        <div className="admin-panel" key={payment._id}>
          <p><strong>{booking.reference}</strong> · {booking.contactName} · {booking.attendeeCount} guests · {naira(booking.totalAmount)}</p>
          <p>Submitted {new Date(payment.submittedAt).toLocaleString()}</p>
          <a href={`/api/admin/receipts/${payment._id}`} target="_blank" rel="noreferrer">Open receipt</a>
          <div className="admin-actions">
            <input placeholder="Verification notes" value={notes[payment._id] || ''} onChange={(event) => setNotes({ ...notes, [payment._id]: event.target.value })} />
            <button className="button button-champagne" type="button" onClick={() => { if (confirm('Verify this payment?')) action(payment._id, 'verify') }}>Approve</button>
            <button className="button button-outline" type="button" onClick={() => { if (confirm('Reject this payment?')) action(payment._id, 'reject') }}>Reject</button>
            <button className="button button-outline" type="button" onClick={() => { if (confirm('Request replacement receipt?')) action(payment._id, 'request-replacement') }}>Request replacement</button>
            <a href={`/admin/registrations/${booking._id}`}>Booking detail</a>
          </div>
        </div>
      ))}
    </div>
  )
}