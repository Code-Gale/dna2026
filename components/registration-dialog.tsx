'use client'

import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { ArrowRight, Minus, Plus, X } from 'lucide-react'

function newIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `idemp-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

type Attendee = { name: string; email: string; phone: string; church: string }

const emptyAttendee = (): Attendee => ({ name: '', email: '', phone: '', church: '' })
const naira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`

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

  const total = useMemo(() => pricing.unitPrice * attendees.length, [pricing.unitPrice, attendees.length])
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  const updateAttendee = (index: number, key: keyof Attendee, value: string) =>
    setAttendees((current) => current.map((attendee, i) => (i === index ? { ...attendee, [key]: value } : attendee)))

  const next = () => {
    if (step === 1 && Object.values(contact).some((value) => !value.trim())) {
      return setNotice('Please complete all booking contact details.')
    }
    if (step === 2 && attendees.some((attendee) => Object.values(attendee).some((value) => !value.trim()))) {
      return setNotice('Please complete every attendee’s details before continuing.')
    }
    setNotice('')
    setStep((current) => Math.min(3, current + 1))
  }

  const submit = async () => {
    setSubmitting(true)
    setNotice('')
    try {
      const response = await fetch('/api/registrations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': newIdempotencyKey(),
        },
        body: JSON.stringify({ contact, attendees }),
      })
      const payload = await response.json()
      if (!payload.success) {
        setNotice(payload.error?.message || 'Registration failed.')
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

  const modal = (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="registration-modal" role="dialog" aria-modal="true" aria-labelledby="register-title">
        <button className="modal-close" onClick={onClose} aria-label="Close registration"><X size={20} /></button>
        <p className="eyebrow">YOUR EVENING BEGINS HERE</p>
        <h2 id="register-title">Reserve your place.</h2>
        <div className="step-track" aria-label={`Step ${step} of 3`}>
          <span className={step >= 1 ? 'active' : ''}>01 <i>Booking</i></span><b />
          <span className={step >= 2 ? 'active' : ''}>02 <i>Guests</i></span><b />
          <span className={step >= 3 ? 'active' : ''}>03 <i>Review</i></span>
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
                  {([['name', 'Full name'], ['email', 'Email address'], ['phone', 'Phone number'], ['church', 'Church / Assembly']] as const).map(([key, label]) => (
                    <label className="form-field" key={key}>{label}<input type={key === 'email' ? 'email' : 'text'} value={attendee[key]} onChange={(event) => updateAttendee(index, key, event.target.value)} required /></label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        )}
        {step === 3 && (
          <div className="review-step">
            <p className="form-intro">A lovely evening is just around the corner.</p>
            <div className="review-line"><span>Booking contact</span><strong>{contact.name}</strong></div>
            <div className="review-line"><span>Guests</span><strong>{attendees.length} {attendees.length === 1 ? 'attendee' : 'attendees'}</strong></div>
            <div className="review-line"><span>Ticket price · {pricing.tier === 'EARLY_BIRD' ? 'Early bird' : 'Regular'}</span><strong>{naira(pricing.unitPrice)} each</strong></div>
            <div className="review-total"><span>Total due</span><strong>{naira(total)}</strong></div>
            <div className="notice-panel"><strong>Secure registration.</strong><p>Your booking will be saved and you will receive bank transfer instructions on the next page. Pricing is confirmed on our servers at submission time.</p></div>
          </div>
        )}
        {notice && <p className="form-notice" role="alert">{notice}</p>}
        <div className="modal-actions">
          {step > 1 && <button type="button" className="text-button" onClick={() => { setStep(step - 1); setNotice('') }}>Back</button>}
          {step < 3 ? (
            <button type="button" className="button button-wine" onClick={next}>Continue <ArrowRight size={16} /></button>
          ) : (
            <button type="button" className="button button-wine" onClick={submit} disabled={submitting}>
              {submitting ? 'Submitting…' : 'Complete registration'} <ArrowRight size={16} />
            </button>
          )}
        </div>
      </section>
    </div>
  )

  if (!mounted) return null
  return createPortal(modal, document.body)
}