'use client'

import { useEffect, useState } from 'react'

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Record<string, string | number | boolean> | null>(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    fetch('/api/admin/settings')
      .then((res) => res.json())
      .then((payload) => {
        if (payload.success) {
          const data = payload.data
          setSettings({
            ...data,
            eventDate: new Date(data.eventDate).toISOString().slice(0, 16),
            earlyBirdDeadline: new Date(data.earlyBirdDeadline).toISOString().slice(0, 16),
          })
        }
      })
  }, [])

  const save = async () => {
    if (!settings) return
    const response = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...settings,
        earlyBirdPrice: Number(settings.earlyBirdPrice),
        regularPrice: Number(settings.regularPrice),
        ticketSalesOpen: Boolean(settings.ticketSalesOpen),
        notifyOnRegistration: Boolean(settings.notifyOnRegistration),
        notifyOnVerification: Boolean(settings.notifyOnVerification),
        ...(settings.committeeNonePassword
          ? { committeeNonePassword: String(settings.committeeNonePassword) }
          : {}),
      }),
    })
    const payload = await response.json()
    setNotice(payload.success ? 'Settings saved.' : payload.error?.message || 'Save failed.')
  }

  if (!settings) return <p>Loading settings…</p>

  const fields = [
    'eventName', 'theme', 'eventDate', 'venue', 'venueAddress', 'contactPhone', 'redCarpetTime', 'mainEventTime', 'dressCode',
    'earlyBirdPrice', 'regularPrice', 'earlyBirdDeadline', 'bankName', 'accountName', 'accountNumber', 'bankDemoNotice',
    'paymentInstructions', 'emailSenderName', 'emailSenderEmail',
  ] as const

  return (
    <div>
      <div className="admin-top"><h1>Event settings</h1><button className="button button-champagne" type="button" onClick={save}>Save settings</button></div>
      {notice && <p className="check-in-status ok">{notice}</p>}
      <form className="admin-panel" onSubmit={(event) => { event.preventDefault(); save() }}>
        {fields.map((field) => (
          <label key={field} style={{ display: 'grid', gap: 6, marginBottom: 12 }}>
            {field}
            {field === 'paymentInstructions' || field === 'bankDemoNotice' ? (
              <textarea value={String(settings[field] ?? '')} onChange={(event) => setSettings({ ...settings, [field]: event.target.value })} rows={3} />
            ) : (
              <input
                value={String(settings[field] ?? '')}
                onChange={(event) => setSettings({ ...settings, [field]: event.target.value })}
                type={field.includes('Price') ? 'number' : field.includes('Date') || field.includes('Deadline') ? 'datetime-local' : 'text'}
              />
            )}
          </label>
        ))}
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="checkbox" checked={Boolean(settings.ticketSalesOpen)} onChange={(event) => setSettings({ ...settings, ticketSalesOpen: event.target.checked })} />
          Ticket sales open
        </label>
        <label style={{ display: 'grid', gap: 6, marginTop: 18 }}>
          Committee password (for Upper Assembly at registration)
          <input
            type="password"
            placeholder={settings.committeeNonePasswordConfigured ? 'Enter a new password to change' : 'Set committee password'}
            value={String(settings.committeeNonePassword ?? '')}
            onChange={(event) => setSettings({ ...settings, committeeNonePassword: event.target.value })}
            autoComplete="new-password"
          />
          <small style={{ color: '#786b63' }}>
            Guests who pick <strong>Upper Assembly</strong> must enter this password. Leave blank when saving other settings to keep the current password.
          </small>
        </label>
      </form>
    </div>
  )
}