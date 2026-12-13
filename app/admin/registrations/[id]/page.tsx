'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { adminBadgeClass } from '@/lib/admin/badge'
import { DINNER_TABLES, dinnerTableLabel } from '@/lib/tables'

const naira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`

type BookingDetail = {
  booking: Record<string, unknown>
  attendees: { _id: string; name: string; email: string; phone: string; church: string; table?: string }[]
  payments: { _id: string; status: string; submittedAt: string }[]
  tickets: { _id: string; ticketId: string; status: string; emailStatus: string; attendeeId?: string }[]
}

export default function AdminBookingDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const [data, setData] = useState<BookingDetail | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [notice, setNotice] = useState('')
  const [tableDraft, setTableDraft] = useState<Record<string, string>>({})
  const [backfillBusy, setBackfillBusy] = useState<string | null>(null)

  const load = async () => {
    const response = await fetch(`/api/admin/bookings/${params.id}`)
    const payload = await response.json()
    if (payload.success) {
      setData(payload.data)
      const drafts: Record<string, string> = {}
      for (const row of payload.data.attendees as BookingDetail['attendees']) {
        drafts[row._id] = row.table || ''
      }
      setTableDraft(drafts)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id])

  const ticketByAttendee = useMemo(() => {
    const map = new Map<string, BookingDetail['tickets'][number]>()
    if (!data) return map
    for (const ticket of data.tickets) {
      const attendeeId = ticket.attendeeId ? String(ticket.attendeeId) : ''
      if (attendeeId) map.set(attendeeId, ticket)
    }
    return map
  }, [data])

  const deleteRegistration = async () => {
    if (!data) return
    const reference = String((data.booking as { reference: string }).reference)
    const typed = window.prompt(
      `This permanently deletes booking ${reference}, all guests, payments, and tickets.\n\nType ${reference} to confirm.`
    )
    if (typed?.trim().toUpperCase() !== reference.toUpperCase()) {
      if (typed !== null) setNotice('Delete cancelled — reference did not match.')
      return
    }
    setDeleting(true)
    setNotice('')
    try {
      const response = await fetch(`/api/admin/bookings/${params.id}`, { method: 'DELETE' })
      const payload = await response.json()
      if (!payload.success) {
        setNotice(payload.error?.message || 'Delete failed.')
        setDeleting(false)
        return
      }
      router.push('/admin/registrations')
      router.refresh()
    } catch {
      setNotice('Delete could not be completed.')
      setDeleting(false)
    }
  }

  const issueTickets = async () => {
    if (!confirm('Issue tickets for this booking?')) return
    const response = await fetch(`/api/admin/bookings/${params.id}/issue-tickets`, { method: 'POST' })
    const payload = await response.json()
    setNotice(payload.success ? 'Tickets issued.' : payload.error?.message || 'Issuance failed.')
    load()
  }

  const backfillTable = async (attendeeId: string) => {
    const table = tableDraft[attendeeId]
    if (!table) {
      setNotice('Choose a table first.')
      return
    }
    if (!confirm('Save this table, reissue the ticket PDF, and email it to the guest?')) return
    setBackfillBusy(attendeeId)
    setNotice('')
    try {
      const response = await fetch(`/api/admin/attendees/${attendeeId}/table`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table }),
      })
      const payload = await response.json()
      setNotice(
        payload.success
          ? `Table saved. Ticket ${payload.data.ticketId} ${payload.data.reissued ? 'reissued' : 'issued'} and emailed.`
          : payload.error?.message || 'Backfill failed.'
      )
      load()
    } catch {
      setNotice('Backfill could not be completed.')
    }
    setBackfillBusy(null)
  }

  if (!data) return <p className="admin-loading">Loading booking…</p>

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

  const canBackfill = booking.paymentStatus === 'VERIFIED'

  return (
    <div>
      <div className="admin-top">
        <h1>Booking {booking.reference}</h1>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {booking.paymentStatus === 'VERIFIED' && booking.ticketStatus !== 'ISSUED' && (
            <button className="button button-champagne" type="button" onClick={issueTickets}>
              Issue tickets
            </button>
          )}
          <button
            className="button button-outline"
            type="button"
            disabled={deleting}
            onClick={deleteRegistration}
            style={{ borderColor: '#8f142f', color: '#8f142f' }}
          >
            {deleting ? 'Deleting…' : 'Delete registration'}
          </button>
        </div>
      </div>
      {notice && <p className="check-in-status ok">{notice}</p>}

      <div className="admin-panel">
        <p className="admin-summary-contact">
          <strong>{booking.contactName}</strong>
          <br />
          {booking.contactEmail} · {booking.contactPhone}
        </p>
        <div className="admin-summary-grid">
          <div className="admin-summary-item">
            <span>Total</span>
            <strong>{naira(booking.totalAmount)}</strong>
          </div>
          <div className="admin-summary-item">
            <span>Guests</span>
            <strong>{booking.attendeeCount}</strong>
          </div>
          <div className="admin-summary-item">
            <span>Payment</span>
            <strong>
              <span className={adminBadgeClass(booking.paymentStatus)}>{booking.paymentStatus}</span>
            </strong>
          </div>
          <div className="admin-summary-item">
            <span>Tickets</span>
            <strong>
              <span className={adminBadgeClass(booking.ticketStatus)}>{booking.ticketStatus}</span>
            </strong>
          </div>
        </div>
      </div>

      <section className="admin-section">
        <h2 className="admin-section-title">Attendees</h2>
        <p className="admin-section-hint" style={{ marginBottom: 12, fontSize: 12, color: '#786b63' }}>
          For older registrations without a table, choose a table and use backfill to reissue and resend that guest’s ticket.
        </p>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Zone</th>
                <th>Table</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.attendees.map((row) => {
                const ticket = ticketByAttendee.get(row._id)
                return (
                  <tr key={row._id}>
                    <td>{row.name}</td>
                    <td>{row.email}</td>
                    <td>{row.phone}</td>
                    <td>{row.church}</td>
                    <td>
                      <select
                        value={tableDraft[row._id] ?? ''}
                        onChange={(event) =>
                          setTableDraft((current) => ({ ...current, [row._id]: event.target.value }))
                        }
                        style={{ minWidth: 200 }}
                      >
                        <option value="">Not set</option>
                        {DINNER_TABLES.map((table) => (
                          <option key={table.id} value={table.id}>
                            {table.label}
                          </option>
                        ))}
                      </select>
                      {row.table && (
                        <div style={{ fontSize: 11, color: '#786b63', marginTop: 4 }}>
                          Saved: {dinnerTableLabel(row.table)}
                        </div>
                      )}
                      {ticket && (
                        <div style={{ fontSize: 11, color: '#786b63', marginTop: 4 }}>
                          Ticket: {ticket.ticketId}
                        </div>
                      )}
                    </td>
                    <td>
                      {canBackfill ? (
                        <button
                          className="button button-outline"
                          type="button"
                          disabled={!tableDraft[row._id] || backfillBusy === row._id}
                          onClick={() => backfillTable(row._id)}
                        >
                          {backfillBusy === row._id
                            ? 'Working…'
                            : ticket
                              ? 'Save table & reissue ticket'
                              : 'Save table & issue ticket'}
                        </button>
                      ) : (
                        <span style={{ fontSize: 11, color: '#a79b90' }}>Verify payment first</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-section">
        <h2 className="admin-section-title">Payment submissions</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Submitted</th>
                <th>Receipt</th>
              </tr>
            </thead>
            <tbody>
              {data.payments.map((row) => (
                <tr key={row._id}>
                  <td>
                    <span className={adminBadgeClass(row.status)}>{row.status}</span>
                  </td>
                  <td>{new Date(row.submittedAt).toLocaleString()}</td>
                  <td>
                    <a href={`/api/admin/receipts/${row._id}`} target="_blank" rel="noreferrer">
                      View receipt
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-section">
        <h2 className="admin-section-title">Tickets</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Ticket ID</th>
                <th>Status</th>
                <th>Email</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.tickets.length === 0 ? (
                <tr>
                  <td colSpan={4}>No tickets issued yet.</td>
                </tr>
              ) : (
                data.tickets.map((row) => (
                  <tr key={row._id}>
                    <td>{row.ticketId}</td>
                    <td>
                      <span className={adminBadgeClass(row.status)}>{row.status}</span>
                    </td>
                    <td>
                      <span className={adminBadgeClass(row.emailStatus)}>{row.emailStatus}</span>
                    </td>
                    <td>
                      <button
                        className="button button-outline"
                        type="button"
                        onClick={() =>
                          fetch(`/api/admin/tickets/${row.ticketId}/resend`, { method: 'POST' }).then(() =>
                            setNotice(`Resend queued for ${row.ticketId}`)
                          )
                        }
                      >
                        Resend email
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}