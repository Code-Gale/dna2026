'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { adminBadgeClass } from '@/lib/admin/badge'

type TableSummary = {
  id: string
  label: string
  taken: number
  capacity: number | null
  remaining: number | null
  soldOut: boolean
  unlimited: boolean
}

type TableGuest = {
  _id: string
  name: string
  email: string
  bookingReference: string
  paymentStatus: string
  bookingId: string
}

export default function AdminTablesPage() {
  const [summary, setSummary] = useState<TableSummary[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [guests, setGuests] = useState<TableGuest[]>([])
  const [loadingGuests, setLoadingGuests] = useState(false)

  const loadSummary = async () => {
    const response = await fetch('/api/admin/tables')
    const payload = await response.json()
    if (payload.success) setSummary(payload.data.summary)
  }

  const loadGuests = async (tableId: string) => {
    setLoadingGuests(true)
    setSelected(tableId)
    const response = await fetch(`/api/admin/tables?table=${encodeURIComponent(tableId)}`)
    const payload = await response.json()
    if (payload.success) setGuests(payload.data.attendees)
    setLoadingGuests(false)
  }

  useEffect(() => {
    loadSummary()
  }, [])

  return (
    <div>
      <div className="admin-top">
        <h1>Tables</h1>
        <Link className="button button-outline" href="/admin/registrations?view=guests&sort=table&seatedOnly=true">
          Confirmed guests by table
        </Link>
      </div>
      <p style={{ fontSize: 13, color: '#786b63', marginBottom: 16 }}>
        Seat counts include guests whose payment is <strong>verified</strong> and whose ticket is{' '}
        <strong>issued</strong> only. Pending or unpaid choices do not fill tables. Upper Assembly has no seat limit.
      </p>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Table</th>
              <th>Seats taken</th>
              <th>Seats left</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {summary.map((row) => (
              <tr key={row.id} className={row.soldOut ? 'row-muted' : ''}>
                <td><strong>{row.label}</strong></td>
                <td>{row.taken}</td>
                <td>{row.unlimited ? '—' : row.remaining}</td>
                <td>
                  {row.unlimited ? (
                    <span className={adminBadgeClass('VERIFIED')}>Open · unlimited</span>
                  ) : row.soldOut ? (
                    <span className={adminBadgeClass('REJECTED')}>Sold out</span>
                  ) : (
                    <span className={adminBadgeClass('PENDING')}>{row.remaining} left</span>
                  )}
                </td>
                <td>
                  <button className="button button-outline" type="button" onClick={() => loadGuests(row.id)}>
                    View guests
                  </button>
                  <Link
                    href={`/admin/registrations?view=guests&table=${encodeURIComponent(row.id)}&seatedOnly=true`}
                    style={{ marginLeft: 8 }}
                  >
                    Filter list
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <section className="admin-section">
          <h2 className="admin-section-title">
            {summary.find((row) => row.id === selected)?.label ?? selected} — confirmed guests
          </h2>
          {loadingGuests ? (
            <p className="admin-loading">Loading guests…</p>
          ) : guests.length === 0 ? (
            <p>No guests on this table yet.</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Booking</th>
                    <th>Payment</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {guests.map((guest) => (
                    <tr key={guest._id}>
                      <td>{guest.name}</td>
                      <td>{guest.email}</td>
                      <td>{guest.bookingReference}</td>
                      <td>{guest.paymentStatus}</td>
                      <td>
                        <Link href={`/admin/registrations/${guest.bookingId}`}>Booking</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}