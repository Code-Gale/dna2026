'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { DINNER_TABLES } from '@/lib/tables'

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

type GuestRow = {
  _id: string
  name: string
  email: string
  tableLabel: string
  bookingId: string
  bookingReference: string
  paymentStatus: string
}

type Pagination = { page: number; limit: number; total: number }

const naira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`
const PAGE_SIZE = 20

function AdminRegistrationsContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const view = searchParams.get('view') === 'guests' ? 'guests' : 'bookings'
  const page = Math.max(1, Number(searchParams.get('page') || 1))

  const [q, setQ] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('VERIFIED')
  const [table, setTable] = useState('')
  const [sort, setSort] = useState('-createdAt')

  const [bookings, setBookings] = useState<Booking[]>([])
  const [guests, setGuests] = useState<GuestRow[]>([])
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: PAGE_SIZE, total: 0 })
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setQ(searchParams.get('q') ?? '')
    const paymentParam = searchParams.get('paymentStatus')
    setPaymentStatus(paymentParam === 'all' ? 'all' : paymentParam ?? 'VERIFIED')
    setTable(searchParams.get('table') ?? '')
    setSort(searchParams.get('sort') ?? (view === 'guests' ? 'table' : '-createdAt'))
  }, [searchParams, view])

  useEffect(() => {
    if (view !== 'bookings') return
    if (searchParams.get('view') === 'guests') return
    if (searchParams.has('paymentStatus')) return
    const params = new URLSearchParams(searchParams.toString())
    params.set('paymentStatus', 'VERIFIED')
    router.replace(`/admin/registrations?${params.toString()}`)
  }, [searchParams, view, router])

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
        })
        const query = searchParams.get('q')?.trim()
        const tableFilter = searchParams.get('table')?.trim()
        if (query) params.set('q', query)
        if (tableFilter) params.set('table', tableFilter)

        if (view === 'guests') {
          const guestSort = searchParams.get('sort') || 'table'
          params.set('sort', guestSort === '-createdAt' ? 'table' : guestSort)
          if (searchParams.get('seatedOnly') === 'false') params.set('seatedOnly', 'false')
          else params.set('seatedOnly', 'true')
          const response = await fetch(`/api/admin/attendees?${params.toString()}`)
          const payload = await response.json()
          if (payload.success) {
            setGuests(payload.data.data)
            setPagination(payload.data.pagination)
          }
        } else {
          const payment = searchParams.get('paymentStatus') ?? 'VERIFIED'
          const bookingSort = searchParams.get('sort') || '-createdAt'
          if (payment && payment !== 'all') params.set('paymentStatus', payment)
          if (bookingSort) params.set('sort', bookingSort)
          const response = await fetch(`/api/admin/bookings?${params.toString()}`)
          const payload = await response.json()
          if (payload.success) {
            setBookings(payload.data.data)
            setPagination(payload.data.pagination)
          }
        }
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [searchParams, view, page])

  const pushFilters = (next: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams()
    const nextView = (next.view as string) ?? view
    if (nextView === 'guests') params.set('view', 'guests')

    const fields = {
      q: (next.q as string) ?? q,
      paymentStatus: (next.paymentStatus as string) ?? paymentStatus,
      table: (next.table as string) ?? table,
      sort: (next.sort as string) ?? sort,
      page: String(next.page ?? 1),
    }

    if (fields.q.trim()) params.set('q', fields.q.trim())
    if (fields.table) params.set('table', fields.table)
    if (nextView === 'bookings') {
      const payment = fields.paymentStatus || 'VERIFIED'
      if (payment !== 'all') params.set('paymentStatus', payment)
      else params.set('paymentStatus', 'all')
    }
    if (fields.sort) params.set('sort', fields.sort)
    if (nextView === 'guests') {
      const seatedOnlyVal =
        (next.seatedOnly as string) ?? (searchParams.get('seatedOnly') !== 'false' ? 'true' : 'false')
      params.set('seatedOnly', seatedOnlyVal)
    }
    if (Number(fields.page) > 1) params.set('page', fields.page)

    router.push(`/admin/registrations?${params.toString()}`)
  }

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
    if (payload.success) pushFilters({ page })
  }

  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.limit))

  return (
    <div>
      <div className="admin-top">
        <h1>Registrations</h1>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link className="button button-outline" href="/admin/tables">
            Table overview
          </Link>
          <a className="button button-outline" href="/api/admin/exports/bookings">
            Export XLSX
          </a>
        </div>
      </div>
      {notice && <p className="check-in-status ok">{notice}</p>}

      <div className="admin-panel admin-actions" style={{ flexWrap: 'wrap', gap: 10 }}>
        <button
          type="button"
          className={view === 'bookings' ? 'button button-wine' : 'button button-outline'}
          onClick={() => pushFilters({ view: 'bookings', sort: '-createdAt', page: 1 })}
        >
          By booking
        </button>
        <button
          type="button"
          className={view === 'guests' ? 'button button-wine' : 'button button-outline'}
          onClick={() => pushFilters({ view: 'guests', sort: 'table', seatedOnly: 'true', page: 1 })}
        >
          By guest (table order)
        </button>
      </div>

      <div className="admin-panel admin-actions">
        <input
          placeholder={view === 'guests' ? 'Search guest name or email' : 'Search reference, name, email'}
          value={q}
          onChange={(event) => setQ(event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && pushFilters({ q, page: 1 })}
        />
        <select value={table} onChange={(event) => setTable(event.target.value)}>
          <option value="">All tables</option>
          {DINNER_TABLES.map((row) => (
            <option key={row.id} value={row.id}>
              {row.label}
            </option>
          ))}
        </select>
        {view === 'bookings' && (
          <>
            <select value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value)}>
              <option value="all">All payment statuses</option>
              <option value="VERIFIED">Verified</option>
              <option value="PENDING">Pending</option>
              <option value="PAYMENT_SUBMITTED">Submitted</option>
              <option value="REJECTED">Rejected</option>
              <option value="REPLACEMENT_REQUESTED">Replacement requested</option>
            </select>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="-createdAt">Newest first</option>
              <option value="createdAt">Oldest first</option>
            </select>
          </>
        )}
        {view === 'guests' && (
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="table">Table order</option>
            <option value="name">Guest name</option>
          </select>
        )}
        <button className="button button-wine" type="button" onClick={() => pushFilters({ q, paymentStatus, table, sort, page: 1 })}>
          Apply filters
        </button>
        {view === 'guests' && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={searchParams.get('seatedOnly') === 'false'}
              onChange={(event) =>
                pushFilters({ seatedOnly: event.target.checked ? 'false' : 'true', page: 1 })
              }
            />
            Include guests without verified payment and issued ticket
          </label>
        )}
      </div>

      <p style={{ fontSize: 12, color: '#786b63', margin: '0 0 12px' }}>
        {loading
          ? 'Loading…'
          : `${pagination.total} ${view === 'guests' ? 'guests' : 'bookings'} · page ${page} of ${totalPages}${
              view === 'guests' && searchParams.get('seatedOnly') !== 'false'
                ? ' · confirmed seats only'
                : ''
            }`}
      </p>

      {view === 'bookings' ? (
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
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan={7}>No bookings on this page.</td>
                </tr>
              ) : (
                bookings.map((item) => (
                  <tr key={item._id}>
                    <td>{item.reference}</td>
                    <td>
                      {item.contactName}
                      <br />
                      <small>{item.contactEmail}</small>
                    </td>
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
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Table</th>
                <th>Guest</th>
                <th>Email</th>
                <th>Booking</th>
                <th>Payment</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {guests.length === 0 ? (
                <tr>
                  <td colSpan={6}>No guests on this page.</td>
                </tr>
              ) : (
                guests.map((row) => (
                  <tr key={row._id}>
                    <td>{row.tableLabel}</td>
                    <td>{row.name}</td>
                    <td>{row.email}</td>
                    <td>{row.bookingReference}</td>
                    <td>{row.paymentStatus}</td>
                    <td>
                      <Link href={`/admin/registrations/${row.bookingId}`}>View booking</Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="admin-panel admin-actions" style={{ marginTop: 16 }}>
        <button
          className="button button-outline"
          type="button"
          disabled={page <= 1}
          onClick={() => pushFilters({ page: page - 1 })}
        >
          Previous
        </button>
        <span style={{ fontSize: 13 }}>
          Page {page} of {totalPages}
        </span>
        <button
          className="button button-outline"
          type="button"
          disabled={page >= totalPages}
          onClick={() => pushFilters({ page: page + 1 })}
        >
          Next
        </button>
      </div>
    </div>
  )
}

export default function AdminRegistrationsPage() {
  return (
    <Suspense fallback={<p className="admin-loading">Loading registrations…</p>}>
      <AdminRegistrationsContent />
    </Suspense>
  )
}