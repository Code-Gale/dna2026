'use client'

import { useEffect, useState } from 'react'

type Stats = {
  totalBookings: number
  totalAttendees: number
  totalExpectedRevenue: number
  totalVerifiedRevenue: number
  pendingPaymentVerifications: number
  verifiedPayments: number
  rejectedPayments: number
  ticketsIssued: number
  ticketsRemaining: number
  checkedInCount: number
  earlyBirdBookings: number
  regularBookings: number
}

const naira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null)

  useEffect(() => {
    fetch('/api/admin/dashboard')
      .then((res) => res.json())
      .then((payload) => {
        if (payload.success) setStats(payload.data)
      })
  }, [])

  if (!stats) {
    return <p className="admin-loading">Loading dashboard…</p>
  }

  const metrics = [
    ['Total bookings', stats.totalBookings],
    ['Total attendees', stats.totalAttendees],
    ['Expected revenue', naira(stats.totalExpectedRevenue)],
    ['Verified revenue', naira(stats.totalVerifiedRevenue)],
    ['Pending verifications', stats.pendingPaymentVerifications],
    ['Verified payments', stats.verifiedPayments],
    ['Rejected payments', stats.rejectedPayments],
    ['Tickets issued', stats.ticketsIssued],
    ['Tickets remaining', stats.ticketsRemaining],
    ['Checked in', stats.checkedInCount],
    ['Early bird sales', stats.earlyBirdBookings],
    ['Regular sales', stats.regularBookings],
  ]

  return (
    <div>
      <div className="admin-top"><h1>Dashboard</h1></div>
      <div className="admin-metrics">
        {metrics.map(([label, value]) => (
          <div className="admin-metric" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
    </div>
  )
}