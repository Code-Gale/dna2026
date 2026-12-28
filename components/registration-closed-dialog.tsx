'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { REGISTRATION_CLOSED_MESSAGE } from '@/lib/registration-sales'

export function RegistrationClosedDialog({ onClose }: { onClose: () => void }) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  if (!mounted) return null

  return createPortal(
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="registration-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="registration-closed-title"
      >
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>
        <p className="eyebrow">REGISTRATION</p>
        <h2 id="registration-closed-title">Registration closed</h2>
        <p className="form-intro" style={{ marginBottom: 28, lineHeight: 1.55 }}>
          {REGISTRATION_CLOSED_MESSAGE}
        </p>
        <button type="button" className="button button-wine" onClick={onClose}>
          Understood
        </button>
      </section>
    </div>,
    document.body
  )
}