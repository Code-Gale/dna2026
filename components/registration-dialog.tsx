'use client'

import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { ArrowRight, Minus, Plus, X } from 'lucide-react'
import {
  DINNER_TABLES,
  dinnerTableSeatCap,
  TABLE_NONE_ID,
  type DinnerTableId,
  dinnerTableLabel,
  tableSelectableForGuest,
} from '@/lib/tables'
import {
  REGISTRATION_CLOSED_CODE,
  REGISTRATION_CLOSED_MESSAGE,
} from '@/lib/registration-sales'

function newIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `idemp-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

type Attendee = {
  name: string
  email: string
  phone: string
  church: string
  table: DinnerTableId | ''
}

const emptyAttendee = (): Attendee => ({ name: '', email: '', phone: '', church: '', table: '' })
const naira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`
const STEP_COUNT = 4

type PricingPreview = { unitPrice: number; tier: string }

export function RegistrationDialog({
  onClose,
  pricing,
}: {
  onClose: () => void
  pricing: PricingPreview
}) {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [attendees, setAttendees] = useState<Attendee[]>([emptyAttendee()])
  const [contact, setContact] = useState({ name: '', email: '', phone: '' })
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [noneModalGuest, setNoneModalGuest] = useState<number | null>(null)
  const [nonePasswordInput, setNonePasswordInput] = useState('')
  const [noneModalError, setNoneModalError] = useState('')
  const [noneModalBusy, setNoneModalBusy] = useState(false)
  const [noneUnlock, setNoneUnlock] = useState<Record<number, string>>({})
  const [tableOccupancy, setTableOccupancy] = useState<Record<string, number>>({})
  const [tablesLoading, setTablesLoading] = useState(false)
  const [salesOpen, setSalesOpen] = useState<boolean | null>(null)

  const total = useMemo(() => pricing.unitPrice * attendees.length, [pricing.unitPrice, attendees.length])
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    fetch('/api/public/pricing')
      .then((res) => res.json())
      .then((payload) => {
        if (payload.success) setSalesOpen(Boolean(payload.data.ticketSalesOpen))
        else setSalesOpen(false)
      })
      .catch(() => setSalesOpen(false))
  }, [])

  useEffect(() => {
    setMounted(true)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  const refreshTableOccupancy = async () => {
    setTablesLoading(true)
    try {
      const response = await fetch('/api/public/tables')
      const payload = await response.json()
      if (payload.success && Array.isArray(payload.data?.tables)) {
        const occupancy: Record<string, number> = {}
        for (const row of payload.data.tables as { id: string; taken: number }[]) {
          occupancy[row.id] = row.taken
        }
        setTableOccupancy(occupancy)
      }
    } catch {
      /* keep previous occupancy */
    }
    setTablesLoading(false)
  }

  useEffect(() => {
    if (step === 3) refreshTableOccupancy()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step])

  const updateAttendee = (index: number, key: keyof Attendee, value: string) =>
    setAttendees((current) => current.map((attendee, i) => (i === index ? { ...attendee, [key]: value } : attendee)))

  const onTableChange = (index: number, value: string) => {
    if (value === TABLE_NONE_ID) {
      updateAttendee(index, 'table', TABLE_NONE_ID)
      setNoneUnlock((current) => {
        if (!(index in current)) return current
        const next = { ...current }
        delete next[index]
        return next
      })
      setNonePasswordInput('')
      setNoneModalError('')
      setNoneModalGuest(index)
      return
    }
    setNoneUnlock((current) => {
      if (!(index in current)) return current
      const next = { ...current }
      delete next[index]
      return next
    })
    updateAttendee(index, 'table', value as DinnerTableId)
  }

  const confirmNonePassword = async () => {
    if (noneModalGuest === null) return
    setNoneModalBusy(true)
    setNoneModalError('')
    try {
      const response = await fetch('/api/public/table-none/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: nonePasswordInput }),
      })
      const payload = await response.json()
      if (!payload.success || !payload.data?.valid) {
        setNoneModalError('Incorrect committee password. Choose another table or try again.')
        setNoneModalBusy(false)
        return
      }
      setNoneUnlock((current) => ({ ...current, [noneModalGuest]: nonePasswordInput }))
      setNoneModalGuest(null)
      setNonePasswordInput('')
    } catch {
      setNoneModalError('Could not verify the password. Please try again.')
    }
    setNoneModalBusy(false)
  }

  const cancelNoneSelection = () => {
    if (noneModalGuest !== null) {
      updateAttendee(noneModalGuest, 'table', '')
    }
    setNoneModalGuest(null)
    setNonePasswordInput('')
    setNoneModalError('')
  }

  const next = () => {
    if (step === 1 && Object.values(contact).some((value) => !value.trim())) {
      return setNotice('Please complete all booking contact details.')
    }
    if (step === 2 && attendees.some((a) => !a.name.trim() || !a.email.trim() || !a.phone.trim() || !a.church.trim())) {
      return setNotice('Please complete every attendee’s details before continuing.')
    }
    if (step === 2) {
      void refreshTableOccupancy()
    }
    if (step === 3) {
      const missingTable = attendees.some((attendee) => !attendee.table)
      if (missingTable) return setNotice('Please choose a table for every guest.')
      const fullSelection = attendees.some((attendee, index) => {
        if (!attendee.table) return false
        return !tableSelectableForGuest(tableOccupancy, attendees.map((g) => g.table), index, attendee.table)
      })
      if (fullSelection) {
        return setNotice('One or more tables are full. Please adjust your choices.')
      }
      const lockedNone = attendees.some(
        (attendee, index) => attendee.table === TABLE_NONE_ID && !noneUnlock[index]
      )
      if (lockedNone) {
        return setNotice('Upper Assembly is for committee members only. Verify the password or pick another table.')
      }
    }
    setNotice('')
    setStep((current) => Math.min(STEP_COUNT, current + 1))
  }

  const submit = async () => {
    setSubmitting(true)
    setNotice('')
    try {
      const payloadAttendees = attendees.map((attendee, index) => {
        const base = {
          name: attendee.name,
          email: attendee.email,
          phone: attendee.phone,
          church: attendee.church,
          table: attendee.table,
        }
        if (attendee.table === TABLE_NONE_ID) {
          return { ...base, committeeNonePassword: noneUnlock[index] }
        }
        return base
      })

      const response = await fetch('/api/registrations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': newIdempotencyKey(),
        },
        body: JSON.stringify({ contact, attendees: payloadAttendees }),
      })
      const payload = await response.json()
      if (!payload.success) {
        const message = payload.error?.message || 'Registration failed.'
        setNotice(
          payload.error?.code === REGISTRATION_CLOSED_CODE ? REGISTRATION_CLOSED_MESSAGE : message
        )
        setSubmitting(false)
        return
      }
      const token = payload.data.verificationToken
      const query = new URLSearchParams({
        email: contact.email,
        ...(token ? { token } : {}),
      })
      router.push(`/payment/${payload.data.reference}?${query.toString()}`)
    } catch {
      setNotice('Registration could not be completed. Please try again.')
      setSubmitting(false)
    }
  }

  const closedModal = (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="registration-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="register-closed-title"
      >
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>
        <p className="eyebrow">REGISTRATION</p>
        <h2 id="register-closed-title">Registration closed</h2>
        <p className="form-intro" style={{ marginBottom: 28, lineHeight: 1.55 }}>
          {REGISTRATION_CLOSED_MESSAGE}
        </p>
        <button type="button" className="button button-wine" onClick={onClose}>
          Understood
        </button>
      </section>
    </div>
  )

  const modal = (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="registration-modal" role="dialog" aria-modal="true" aria-labelledby="register-title">
        <button className="modal-close" onClick={onClose} aria-label="Close registration"><X size={20} /></button>
        <p className="eyebrow">YOUR EVENING BEGINS HERE</p>
        <h2 id="register-title">Reserve your place.</h2>
        <div className="step-track" aria-label={`Step ${step} of ${STEP_COUNT}`}>
          <span className={step >= 1 ? 'active' : ''}>01 <i>Booking</i></span><b />
          <span className={step >= 2 ? 'active' : ''}>02 <i>Guests</i></span><b />
          <span className={step >= 3 ? 'active' : ''}>03 <i>Tables</i></span><b />
          <span className={step >= 4 ? 'active' : ''}>04 <i>Review</i></span>
        </div>
        {step === 1 && (
          <div className="form-fields">
            <p className="form-intro">Who should we contact about this booking?</p>
            {([['name', 'Booking contact name', 'Full name'], ['email', 'Email address', 'you@example.com'], ['phone', 'Phone number', '+234']] as const).map(([key, label, placeholder]) => (
              <label className="form-field" key={key}>{label}<input type={key === 'email' ? 'email' : 'text'} placeholder={placeholder} value={contact[key]} onChange={(event) => setContact({ ...contact, [key]: event.target.value })} required /></label>
            ))}
          </div>
        )}
        {step === 2 && (
          <div className="attendee-form">
            <div className="attendee-heading">
              <p className="form-intro">Guest details <span>{attendees.length} {attendees.length === 1 ? 'guest' : 'guests'}</span></p>
              <button type="button" className="add-guest" onClick={() => setAttendees([...attendees, emptyAttendee()])}><Plus size={15} /> Add guest</button>
            </div>
            {attendees.map((attendee, index) => (
              <fieldset className="attendee-fieldset" key={index}>
                <legend>GUEST {String(index + 1).padStart(2, '0')}{attendees.length > 1 && <button type="button" aria-label={`Remove guest ${index + 1}`} onClick={() => setAttendees(attendees.filter((_, i) => i !== index))}><Minus size={14} /></button>}</legend>
                <div className="attendee-grid">
                  {([['name', 'Full name'], ['email', 'Email address'], ['phone', 'Phone number'], ['church', 'Zone']] as const).map(([key, label]) => (
                    <label className="form-field" key={key}>{label}<input type={key === 'email' ? 'email' : 'text'} value={attendee[key]} onChange={(event) => updateAttendee(index, key, event.target.value)} required /></label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        )}
        {step === 3 && (
          <div className="table-step">
            <p className="form-intro">
              Which table would each guest like to join?{' '}
              <span style={{ display: 'block', fontSize: 11, color: '#786b63', marginTop: 6 }}>
                Most tables seat up to 10 guests. Full tables are hidden. Upper Assembly is unlimited.
                {tablesLoading ? ' Refreshing availability…' : ''}
              </span>
            </p>
            {attendees.map((attendee, index) => (
              <label className="form-field table-field" key={index}>
                <span>Guest {index + 1} · {attendee.name || 'Unnamed guest'}</span>
                <select
                  value={attendee.table}
                  onChange={(event) => onTableChange(index, event.target.value)}
                  required
                >
                  <option value="">Select a table</option>
                  {DINNER_TABLES.map((table) => {
                    const selectable = tableSelectableForGuest(
                      tableOccupancy,
                      attendees.map((guest) => guest.table),
                      index,
                      table.id
                    )
                    if (!selectable) return null
                    const cap = dinnerTableSeatCap(table.id)
                    const taken = tableOccupancy[table.id] ?? 0
                    const inForm = attendees.filter((guest, i) => i !== index && guest.table === table.id).length
                    const left =
                      cap === null ? null : Math.max(0, cap - taken - inForm)
                    return (
                      <option key={table.id} value={table.id}>
                        {table.label}
                        {left !== null && left <= 3 ? ` · ${left} left` : ''}
                      </option>
                    )
                  })}
                </select>
                {attendee.table === TABLE_NONE_ID && !noneUnlock[index] && (
                  <small className="table-hint">Committee password required for Upper Assembly.</small>
                )}
              </label>
            ))}
          </div>
        )}
        {step === 4 && (
          <div className="review-step">
            <p className="form-intro">A lovely evening is just around the corner.</p>
            <div className="review-line"><span>Booking contact</span><strong>{contact.name}</strong></div>
            <div className="review-line"><span>Guests</span><strong>{attendees.length} {attendees.length === 1 ? 'attendee' : 'attendees'}</strong></div>
            <div className="review-line"><span>Ticket price · {pricing.tier === 'EARLY_BIRD' ? 'Early bird' : 'Regular'}</span><strong>{naira(pricing.unitPrice)} each</strong></div>
            <div className="review-total"><span>Total due</span><strong>{naira(total)}</strong></div>
            <div className="review-tables">
              <p className="form-intro" style={{ marginTop: 18 }}>Table choices</p>
              {attendees.map((attendee, index) => (
                <div className="review-line" key={index}>
                  <span>{attendee.name}</span>
                  <strong>{attendee.table ? dinnerTableLabel(attendee.table) : '—'}</strong>
                </div>
              ))}
            </div>
            <div className="notice-panel"><strong>Secure registration.</strong><p>Your booking will be saved and you will receive bank transfer instructions on the next page. Pricing is confirmed on our servers at submission time.</p></div>
          </div>
        )}
        {notice && <p className="form-notice" role="alert">{notice}</p>}
        <div className="modal-actions">
          {step > 1 && <button type="button" className="text-button" onClick={() => { setStep(step - 1); setNotice('') }}>Back</button>}
          {step < STEP_COUNT ? (
            <button type="button" className="button button-wine" onClick={next} disabled={noneModalGuest !== null}>Continue <ArrowRight size={16} /></button>
          ) : (
            <button type="button" className="button button-wine" onClick={submit} disabled={submitting}>
              {submitting ? 'Submitting…' : 'Complete registration'} <ArrowRight size={16} />
            </button>
          )}
        </div>
      </section>
      {noneModalGuest !== null && (
        <section className="registration-submodal" role="dialog" aria-modal="true" aria-labelledby="none-table-title">
          <h3 id="none-table-title">Committee only</h3>
          <p>
            <strong>Upper Assembly</strong> is reserved for committee members. Enter the committee password to continue
            with this option, or cancel and choose another table.
          </p>
          <label className="form-field">
            Committee password
            <input
              type="password"
              value={nonePasswordInput}
              onChange={(event) => setNonePasswordInput(event.target.value)}
              autoFocus
            />
          </label>
          {noneModalError && <p className="form-notice" role="alert">{noneModalError}</p>}
          <div className="modal-actions">
            <button type="button" className="text-button" onClick={cancelNoneSelection}>Choose another table</button>
            <button
              type="button"
              className="button button-wine"
              disabled={!nonePasswordInput.trim() || noneModalBusy}
              onClick={confirmNonePassword}
            >
              {noneModalBusy ? 'Checking…' : 'Confirm'}
            </button>
          </div>
        </section>
      )}
    </div>
  )

  if (!mounted || salesOpen === null) return null
  return createPortal(salesOpen === false ? closedModal : modal, document.body)
}