'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

type Booking = {
  _id: string
  reference: string
  contactName: string
  contactEmail: string
  attendeeCount: number
  totalAmount: number
  paymentStatus: string
  ticketStatus: string
  createdAt: string
}

const naira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`

export default function AdminRegistrationsPage() {
  const [q, setQ] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('')
  const [items, setItems] = useState<Booking[]>([])

  const [notice, setNotice] = useState('')

  const deleteRegistration = async (item: Booking) => {
    const typed = window.prompt(
      `Permanently delete ${item.reference} (${item.contactName})?\n\nType ${item.reference} to confirm.`
    )
    if (typed?.trim().toUpperCase() !== item.reference.toUpperCase()) {
      if (typed !== null) setNotice('Delete cancelled — reference did not match.')
      return
    }
    const response = await fetch(`/api/admin/bookings/${item._id}`, { method: 'DELETE' })
    const payload = await response.json()
    setNotice(payload.success ? `Deleted ${item.reference}.` : payload.error?.message || 'Delete failed.')
    if (payload.success) load()
  }

  const load = async () => {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (paymentStatus) params.set('paymentStatus', paymentStatus)
    const response = await fetch(`/api/admin/bookings?${params.toString()}`)
    const payload = await response.json()
    if (payload.success) setItems(payload.data.data)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div>
      <div className="admin-top">
        <h1>Registrations</h1>
        <a className="button button-outline" href="/api/admin/exports/bookings">Export XLSX</a>
      </div>
      {notice && <p className="check-in-status ok">{notice}</p>}
      <div className="admin-panel admin-actions">
        <input placeholder="Search reference, name, email" value={q} onChange={(event) => setQ(event.target.value)} />
        <select value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value)}>
          <option value="">All payment statuses</option>
          <option value="PENDING">Pending</option>
          <option value="PAYMENT_SUBMITTED">Submitted</option>
          <option value="VERIFIED">Verified</option>
          <option value="REJECTED">Rejected</option>
          <option value="REPLACEMENT_REQUESTED">Replacement requested</option>
        </select>
        <button className="button button-wine" type="button" onClick={load}>Apply filters</button>
      </div>
      <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Reference</th>
            <th>Contact</th>
            <th>Guests</th>
            <th>Total</th>
            <th>Payment</th>
            <th>Tickets</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item._id}>
              <td>{item.reference}</td>
              <td>{item.contactName}<br /><small>{item.contactEmail}</small></td>
              <td>{item.attendeeCount}</td>
              <td>{naira(item.totalAmount)}</td>
              <td>{item.paymentStatus}</td>
              <td>{item.ticketStatus}</td>
              <td className="admin-actions">
                <Link href={`/admin/registrations/${item._id}`}>View</Link>
                <button
                  className="button button-outline"
                  type="button"
                  style={{ marginLeft: 8, borderColor: '#8f142f', color: '#8f142f' }}
                  onClick={() => deleteRegistration(item)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  )
}