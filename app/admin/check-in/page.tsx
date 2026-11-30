'use client'

import { useState } from 'react'

export default function AdminCheckInPage() {
  const [ticketId, setTicketId] = useState('')
  const [qrPayload, setQrPayload] = useState('')
  const [result, setResult] = useState<{ status: string; message: string } | null>(null)

  const run = async () => {
    const response = await fetch('/api/admin/check-in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(qrPayload ? { qrPayload } : {}),
        ...(ticketId ? { ticketId } : {}),
      }),
    })
    const payload = await response.json()
    if (!payload.success) {
      setResult({ status: 'bad', message: payload.error?.message || 'Check-in failed.' })
      return
    }
    const status = payload.data.status
    setResult({
      status: status === 'CHECKED_IN' ? 'ok' : 'warn',
      message:
        status === 'CHECKED_IN'
          ? `Checked in: ${payload.data.attendee?.name || payload.data.ticket?.ticketId}`
          : 'Ticket already checked in.',
    })
  }

  return (
    <div>
      <div className="admin-top"><h1>Check-in</h1></div>
      <div className="admin-panel">
        <label>Manual ticket ID<input value={ticketId} onChange={(event) => setTicketId(event.target.value)} /></label>
        <label>QR payload (ticketId.token)<input value={qrPayload} onChange={(event) => setQrPayload(event.target.value)} /></label>
        <button className="button button-champagne" type="button" onClick={run}>Check in guest</button>
        {result && <p className={`check-in-status ${result.status}`}>{result.message}</p>}
      </div>
    </div>
  )
}