import { beforeAll, afterAll, describe, expect, it } from 'vitest'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { createRegistration } from '@/lib/services/registration'
import { uploadReceipt } from '@/lib/services/payments'
import { verifyPayment } from '@/lib/services/payments'
import { issueTicketsForBooking } from '@/lib/tickets/issue'
import { checkInByQrPayload, checkInByTicketId } from '@/lib/services/checkin'
import { Admin } from '@/models/Admin'
import { ensureEventSettings } from '@/lib/settings'
import { generateQrToken, hashToken } from '@/lib/reference'
import { Ticket } from '@/models/Ticket'

let mongo: MongoMemoryServer

describe('dna-2026 workflow', () => {
  beforeAll(async () => {
    mongo = await MongoMemoryServer.create()
    process.env.MONGODB_URI = mongo.getUri()
    process.env.AUTH_SECRET = 'test-auth-secret-32-characters-minimum'
    process.env.STORAGE_MOCK = 'true'
    await mongoose.connect(process.env.MONGODB_URI)
    await ensureEventSettings()

    const passwordHash = await bcrypt.hash('AdminPass123!', 12)
    await Admin.create({
      name: 'Test Admin',
      email: 'admin@lp38ar.test',
      passwordHash,
      role: 'SUPER_ADMIN',
    })
  })

  afterAll(async () => {
    await mongoose.disconnect()
    await mongo.stop()
  })

  it('runs registration through check-in', async () => {
    const registration = await createRegistration({
      contact: { name: 'Booking Contact', email: 'contact@example.com', phone: '+2348000000000' },
      attendees: [
        { name: 'Guest One', email: 'guest1@example.com', phone: '+234800000001', church: 'Church A', table: 'destiny-kids' },
        { name: 'Guest Two', email: 'guest2@example.com', phone: '+234800000002', church: 'Church B', table: 'the-chosen' },
        { name: 'Guest Three', email: 'guest3@example.com', phone: '+234800000003', church: 'Church C', table: 'iron-breakers' },
      ],
    })

    expect(registration.booking.attendeeCount).toBe(3)
    expect(registration.booking.totalAmount).toBe(registration.booking.unitPrice * 3)

    const png = Buffer.from('89504e470d0a1a0a0000000d494844520100010008060000001f15cc21000000094944415408d763f8ffff3f0002fe0282fec8011c15c6920000000049454e44ae426082', 'hex')
    const file = new File([png], 'receipt.png', { type: 'image/png' })

    const payment = await uploadReceipt(registration.booking._id, registration.booking.reference, file)
    expect(payment.status).toBe('SUBMITTED')

    const admin = await Admin.findOne({ email: 'admin@lp38ar.test' })
    await verifyPayment(payment._id.toString(), admin!._id, 'Verified in integration test')

    const issued = await issueTicketsForBooking(registration.booking._id, admin!._id)
    expect(issued.alreadyIssued).toBe(false)
    expect(issued.tickets?.length).toBe(3)

    const tickets = await Ticket.find({ bookingId: registration.booking._id })
    expect(tickets.length).toBe(3)

    const token = generateQrToken()
    await Ticket.updateOne({ _id: tickets[0]._id }, { qrTokenHash: hashToken(token) })

    const qrPayload = `${tickets[0].ticketId}.${token}`
    const checkIn = await checkInByQrPayload(qrPayload, admin!._id)
    expect(checkIn.status).toBe('CHECKED_IN')

    const duplicate = await checkInByTicketId(tickets[0].ticketId, admin!._id)
    expect(duplicate.status).toBe('ALREADY_CHECKED_IN')
  })
})