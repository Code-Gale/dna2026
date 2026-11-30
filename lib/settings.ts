import { EventSettings } from '@/models/EventSettings'

const defaultSettings = {
  key: 'global',
  eventName: 'Lagos Province 38 Teenagers Dinner & Awards Night 2026',
  theme: 'DIVINELY GIFTED',
  eventDate: new Date('2026-12-30T14:30:00.000Z'),
  venue: 'Destiny Sanctuary',
  venueAddress: 'Alhaji Adetutu, Baale, Egbeda, Lagos, Nigeria',
  contactPhone: '+2348149603848',
  redCarpetTime: '2:00 PM',
  mainEventTime: '3:30 PM',
  dressCode: 'Burgundy & Beige',
  earlyBirdPrice: 6000,
  regularPrice: 7000,
  earlyBirdDeadline: new Date('2026-12-19T22:59:59.000Z'),
  ticketSalesOpen: true,
  bankName: 'DEMO BANK',
  accountName: 'LP38AR EVENT ACCOUNT',
  accountNumber: '0000000000',
  bankDemoNotice:
    'These are demonstration bank details for preview and testing. Replace them in Admin Settings before accepting real transfers.',
  paymentInstructions:
    'Transfer the exact total for your booking. Use your booking reference as the transfer narration. Upload your transfer receipt on the payment page once payment is complete.',
  emailSenderName: 'LP38AR Events',
  emailSenderEmail: 'events@lp38ar.example',
  notifyOnRegistration: true,
  notifyOnVerification: true,
}

export async function getEventSettings() {
  let settings = await EventSettings.findOne({ key: 'global' })
  if (!settings) {
    settings = await EventSettings.create(defaultSettings)
  }
  return settings
}

export async function ensureEventSettings() {
  return getEventSettings()
}