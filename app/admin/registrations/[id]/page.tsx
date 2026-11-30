'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'

const naira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`

type BookingDetail = {
  booking: Record<string, unknown>
  attendees: { _id: string; name: string; email: string; phone: string; church: string }[]
  payments: { _id: string; status: string; submittedAt: string }[]
  tickets: { _id: string; ticketId: string; status: string; emailStatus: string }[]
}

export default function AdminBookingDetailPage() {
  const params = useParams<{ id: string }>()
  const [data, setData] = useState<BookingDetail | null>(null)
  const [notice, setNotice] = useState('')

  const load = async () => {
    const response = await fetch(`/api/admin/bookings/${params.id}`)
    const payload = await response.json()
    if (payload.success) setData(payload.data)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id])

  const issueTickets = async () => {
    if (!confirm('Issue tickets for this booking?')) return
    const response = await fetch(`/api/admin/bookings/${params.id}/issue-tickets`, { method: 'POST' })
    const payload = await response.json()
    setNotice(payload.success ? 'Tickets issued.' : payload.error?.message || 'Issuance failed.')
    load()
  }

  if (!data) return <p>Loading booking…</p>

  const booking = data.booking as {
    reference: string
    contactName: string
    contactEmail: string
    contactPhone: string
    paymentStatus: string
    ticketStatus: string
    totalAmount: number
    attendeeCount: number
  }

  return (
    <div>
      <div className="admin-top">
        <h1>Booking {booking.reference}</h1>
        {booking.paymentStatus === 'VERIFIED' && booking.ticketStatus !== 'ISSUED' && (
          <button className="button button-champagne" type="button" onClick={issueTickets}>Issue tickets</button>
        )}
      </div>
      {notice && <p className="check-in-status ok">{notice}</p>}
      <div className="admin-panel">
        <p>Contact: {booking.contactName} · {booking.contactEmail} · {booking.contactPhone}</p>
        <p>Total: {naira(booking.totalAmount)} · Guests: {booking.attendeeCount} · Payment: {booking.paymentStatus} · Tickets: {booking.ticketStatus}</p>
      </div>
      <h2>Attendees</h2>
      <table className="admin-table">
        <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Church</th></tr></thead>
        <tbody>{data.attendees.map((row) => <tr key={row._id}><td>{row.name}</td><td>{row.email}</td><td>{row.phone}</td><td>{row.church}</td></tr>)}</tbody>
      </table>
      <h2>Payment submissions</h2>
      <table className="admin-table">
        <thead><tr><th>Status</th><th>Submitted</th><th>Receipt</th></tr></thead>
        <tbody>
          {data.payments.map((row) => (
            <tr key={row._id}>
              <td>{row.status}</td>
              <td>{new Date(row.submittedAt).toLocaleString()}</td>
              <td><a href={`/api/admin/receipts/${row._id}`} target="_blank" rel="noreferrer">View receipt</a></td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Tickets</h2>
      <table className="admin-table">
        <thead><tr><th>Ticket ID</th><th>Status</th><th>Email</th><th /></tr></thead>
        <tbody>
          {data.tickets.map((row) => (
            <tr key={row._id}>
              <td>{row.ticketId}</td>
              <td>{row.status}</td>
              <td>{row.emailStatus}</td>
              <td><button className="button button-outline" type="button" onClick={() => fetch(`/api/admin/tickets/${row.ticketId}/resend`, { method: 'POST' }).then(() => setNotice(`Resend queued for ${row.ticketId}`))}>Resend email</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}