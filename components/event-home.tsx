'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react'
import { RegistrationClosedDialog } from '@/components/registration-closed-dialog'
import { RegistrationDialog } from '@/components/registration-dialog'

const eventPriceFallback = () => 6000
const naira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`

export function EventHome() {
  const [registerOpen, setRegisterOpen] = useState(false)
  const [closedNoticeOpen, setClosedNoticeOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [pricing, setPricing] = useState({
    unitPrice: eventPriceFallback(),
    tier: 'EARLY_BIRD',
    ticketSalesOpen: false,
  })

  useEffect(() => {
    fetch('/api/public/pricing')
      .then((res) => res.json())
      .then((payload) => {
        if (payload.success) {
          setPricing({
            unitPrice: payload.data.unitPrice,
            tier: payload.data.tier,
            ticketSalesOpen: Boolean(payload.data.ticketSalesOpen),
          })
        }
      })
      .catch(() => {})
  }, [])

  const price = pricing.unitPrice

  const requestRegister = () => {
    if (!pricing.ticketSalesOpen) {
      setClosedNoticeOpen(true)
      return
    }
    setRegisterOpen(true)
  }

  return (
    <main>
      <header className="site-header"><a className="brand" href="#home" aria-label="LP38AR home"><span className="brand-mark">38</span><span><b>LAGOS PROVINCE</b><small>TEENAGERS · 2026</small></span></a><button className="mobile-menu" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button><nav className={menuOpen ? 'main-nav open' : 'main-nav'} aria-label="Main navigation"><a href="#about" onClick={() => setMenuOpen(false)}>The evening</a><a href="#details" onClick={() => setMenuOpen(false)}>Event details</a><a href="#tickets" onClick={() => setMenuOpen(false)}>Tickets</a><a href="#contact" onClick={() => setMenuOpen(false)}>Contact</a><button type="button" className="nav-cta" onClick={() => { requestRegister(); setMenuOpen(false) }}>{pricing.ticketSalesOpen ? 'Register now' : 'Registration closed'} <ArrowUpRight size={15} /></button></nav></header>
      <section id="home" className="hero"><Image className="hero-photo" src="/images/gala-hero.png" alt="Candlelit gala table dressed in burgundy florals and champagne gold" fill priority sizes="100vw" /><div className="hero-shade" /><div className="hero-inner"><div className="hero-copy"><p className="hero-kicker"><span /> LAGOS PROVINCE 38 TEENAGERS <span /></p><h1>DINNER <em>&amp;</em><br />AWARDS NIGHT</h1><p className="hero-year">TWO THOUSAND TWENTY SIX</p><div className="hero-theme"><span className="theme-rule" /><span>DIVINELY<br /><i>GIFTED</i></span><span className="theme-rule" /></div><div className="hero-meta"><span>30 DECEMBER 2026</span><i /><span>VICTORY HOUSE · EGBEDA</span></div><button type="button" className="button button-champagne" onClick={requestRegister}>{pricing.ticketSalesOpen ? 'Reserve your place' : 'Registration closed'} <ArrowRight size={17} /></button></div><div className="hero-edition">AN EVENING<br />TO REMEMBER <span>— LAGOS, NIGERIA</span></div></div><a className="scroll-cue" href="#about"><span>SCROLL TO EXPLORE</span><ArrowDown size={15} /></a><span className="hero-index">01 / 05</span></section>
      <div className="ticker" aria-label="Event theme">{pricing.ticketSalesOpen ? <><span>DIVINELY GIFTED</span><i>✳</i><span>30 · 12 · 26</span><i>✳</i><span>AN EVENING OF CELEBRATION</span><i>✳</i><span>DIVINELY GIFTED</span></> : <><span>REGISTRATION IS CLOSED</span><i>✳</i><span>THANK YOU FOR YOUR INTEREST</span><i>✳</i><span>SEE YOU ON 30 DECEMBER 2026</span><i>✳</i><span>REGISTRATION IS CLOSED</span></>}</div>
      <section id="about" className="about-section"><div className="section-label"><span>01</span> A NIGHT FOR OUR OWN</div><div className="about-layout"><div className="about-heading"><p className="eyebrow">THE EVENING</p><h2>A moment<br />made <i>meaningful.</i></h2><div className="gold-stroke" /></div><div className="about-copy"><p className="about-lead">An evening to see one another — and celebrate all that we are becoming.</p><p>Join the teenagers of Lagos Province 38 for a special night of dinner, entertainment, shared laughter and heartfelt appreciation. Together, we’ll honour the spirit, dedication and gifts that make our community extraordinary.</p><p>Come ready for beautiful company, memorable moments, recognition, fun, and a celebration that reminds every young person just how much they matter.</p><button type="button" className="inline-link" onClick={requestRegister}>{pricing.ticketSalesOpen ? 'Be part of the evening' : 'Registration has closed'} <ArrowRight size={16} /></button></div></div><div className="about-bottom"><span>CELEBRATION · APPRECIATION · TOGETHERNESS</span><span>VICTORY HOUSE, EGBEDA</span></div></section>
      <section id="details" className="schedule-section"><div className="schedule-image"><Image src="/images/gala-hero.png" alt="Warmly lit tables prepared for an elegant dinner celebration" fill sizes="50vw" /><div className="schedule-image-caption">THE NIGHT<br /><i>UNFOLDS</i></div></div><div className="schedule-content"><div className="section-label light"><span>02</span> THE EVENING, AT A GLANCE</div><p className="eyebrow">WEDNESDAY · 30 DECEMBER 2026</p><h2>Make an<br /><i>entrance.</i></h2><div className="schedule-list"><div className="schedule-item"><time>2:00<span>PM</span></time><div><b>Red Carpet</b><small>Arrive, gather and take your moment.</small></div><span className="schedule-dot" /></div><div className="schedule-item"><time>3:30<span>PM</span></time><div><b>Main Event</b><small>An evening of dinner and celebration.</small></div><span className="schedule-dot" /></div></div><div className="schedule-foot"><span>VICTORY HOUSE<br />ALHAJI ADETUTU, BAALE, EGBEDA</span><span>LAGOS, NIGERIA</span></div></div></section>
      <section id="tickets" className="ticket-section"><div className="ticket-intro"><div className="section-label"><span>03</span> YOUR PLACE AT THE TABLE</div><p className="eyebrow">AN EVENING WORTH SHARING</p><h2>Come celebrate<br /><i>with us.</i></h2><p>Every ticket brings you into the room for an evening of connection, good company and recognition.</p><button type="button" className="button button-wine" onClick={requestRegister}>{pricing.ticketSalesOpen ? 'Choose your tickets' : 'Registration closed'} <ArrowRight size={17} /></button><span className="ticket-note">ONE BOOKING · FRIENDS WELCOME</span></div><div className="ticket-stack"><article className={`ticket-card early ${pricing.tier === 'EARLY_BIRD' ? 'current' : ''}`}><div className="ticket-perf" /><div className="ticket-top"><span>LP38AR · 2026</span><span>{pricing.tier === 'EARLY_BIRD' ? 'AVAILABLE NOW' : 'UNTIL 19 DEC'}</span></div><p className="ticket-type">01 — EARLY BIRD</p><h3>First<br /><i>in the room.</i></h3><div className="ticket-bottom"><strong>₦6,000</strong><span>per guest</span></div><span className="ticket-stamp">EARLY<br />BIRD</span></article><article className={`ticket-card regular ${pricing.tier === 'REGULAR' ? 'current' : ''}`}><div className="ticket-perf" /><div className="ticket-top"><span>LP38AR · 2026</span><span>FROM 20 DECEMBER</span></div><p className="ticket-type">02 — REGULAR</p><h3>The evening<br /><i>awaits.</i></h3><div className="ticket-bottom"><strong>₦7,000</strong><span>per guest</span></div><span className="ticket-stamp">YOUR<br />PLACE</span></article></div><p className="ticket-deadline">EARLY BIRD PRICING ENDS 19 DECEMBER 2026 · 11:59 PM WAT · Current: {naira(price)}</p></section>
      <section className="dress-section"><div className="dress-image"><Image src="/images/dress-editorial.png" alt="Two guests dressed elegantly in burgundy and champagne beige formalwear" fill sizes="50vw" /></div><div className="dress-content"><div className="section-label light"><span>04</span> THE LOOK</div><p className="eyebrow">DRESS TO THE THEME</p><h2>Burgundy<br /><i>&amp; beige.</i></h2><p>Meet the evening in rich wine tones and warm champagne neutrals. Dress with intention, feel your best, and bring the colors of the night to life.</p><div className="swatches"><span className="swatch burgundy" /><span className="swatch beige" /><span className="swatch gold" /><span>BURGUNDY · BEIGE</span></div></div></section>
      <section className="venue-section"><div className="venue-top"><div><div className="section-label"><span>05</span> FIND YOUR WAY</div><p className="eyebrow">WE’LL SAVE YOU A SEAT</p><h2>See you<br /><i>in Egbeda.</i></h2></div><a className="map-link" href="https://maps.google.com/?q=Victory+House+Egbeda+Lagos+Nigeria" target="_blank" rel="noreferrer">Open directions <ArrowUpRight size={16} /></a></div><div className="venue-details"><span className="venue-pin">LAGOS<br /><b>06°36′N</b></span><div><p>VICTORY HOUSE</p><address>Alhaji Adetutu, Baale<br />Egbeda, Lagos, Nigeria</address></div><div className="venue-contact"><span>QUESTIONS? WE’RE HERE.</span><a href="tel:+2348149603848">+234 814 960 3848</a></div></div></section>
      <section className="faq-section"><div className="faq-intro"><div className="section-label light"><span>06</span> GOOD TO KNOW</div><p className="eyebrow">BEFORE THE EVENING</p><h2>A few things<br /><i>you may wonder.</i></h2></div><div className="faq-list">{[
        ['How do I register?', 'Use “Register now” to enter your booking contact and each guest’s details. After submission you’ll receive a booking reference and payment instructions.'],
        ['Can I register a group?', 'Yes. Add multiple guests under one booking contact. Each guest receives an individual attendee record and ticket after payment verification.'],
        ['How do I pay?', 'Pay by bank transfer using the account details shown on your payment page after registration. Upload your receipt on that page.'],
        ['What about payment receipts and tickets?', 'After upload, our team verifies your payment. Verified bookings receive individual PDF tickets with QR codes by email.'],
        ['What should I wear?', 'The dress code is Burgundy & Beige. We invite you to interpret the palette in a way that feels comfortable and celebratory.'],
        ['Where and when is the event?', 'Wednesday, December 30, 2026 at Victory House, Alhaji Adetutu, Baale, Egbeda, Lagos. Red Carpet begins at 2:00 PM; the Main Event begins at 3:30 PM.'],
      ].map(([question, answer]) => <details className="faq-item" key={question}><summary>{question}<ChevronDown size={18} /></summary><p>{answer}</p></details>)}</div></section>
      <footer id="contact" className="site-footer"><div className="footer-top"><a className="brand footer-brand" href="#home"><span className="brand-mark">38</span><span><b>LAGOS PROVINCE</b><small>TEENAGERS · 2026</small></span></a><p>One night. A lifetime of<br /><i>being divinely gifted.</i></p><button type="button" className="button button-champagne" onClick={requestRegister}>{pricing.ticketSalesOpen ? 'Join the celebration' : 'Registration closed'} <ArrowRight size={16} /></button></div><div className="footer-bottom"><span>© 2026 LAGOS PROVINCE 38 TEENAGERS</span><span>VICTORY HOUSE · EGBEDA, LAGOS</span><a href="https://instagram.com/LP38AR" target="_blank" rel="noreferrer">INSTAGRAM @LP38AR <ArrowUpRight size={13} /></a></div></footer>
      {closedNoticeOpen && <RegistrationClosedDialog onClose={() => setClosedNoticeOpen(false)} />}
      {registerOpen && pricing.ticketSalesOpen && (
        <RegistrationDialog onClose={() => setRegisterOpen(false)} pricing={pricing} />
      )}
    </main>
  )
}