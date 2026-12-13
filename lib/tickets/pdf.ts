import PDFDocument from 'pdfkit'
import QRCode from 'qrcode'
import type { EventSettingsDocument } from '@/models/EventSettings'
import { dinnerTableLabel } from '@/lib/tables'
import { ensurePdfKitFonts } from '@/lib/tickets/pdfkit-setup'

type TicketPdfInput = {
  attendeeName: string
  ticketId: string
  bookingReference: string
  qrPayload: string
  table?: string
  settings: Pick<
    EventSettingsDocument,
    'eventName' | 'theme' | 'eventDate' | 'venue' | 'venueAddress' | 'dressCode'
  >
}

export async function buildTicketPdf(input: TicketPdfInput) {
  ensurePdfKitFonts()
  const qrDataUrl = await QRCode.toDataURL(input.qrPayload, { margin: 1, width: 220 })
  const qrBase64 = qrDataUrl.split(',')[1]
  const qrBuffer = Buffer.from(qrBase64, 'base64')

  const doc = new PDFDocument({ size: 'A5', margin: 36 })
  const chunks: Buffer[] = []

  return await new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    doc.rect(0, 0, doc.page.width, 72).fill('#350710')
    doc.fillColor('#f8f0e5').fontSize(9).text('LP38AR · DINNER & AWARDS NIGHT', 36, 24, { width: doc.page.width - 72 })
    doc.fontSize(18).text(input.settings.eventName, 36, 40, { width: doc.page.width - 72 })

    doc.fillColor('#650b20').fontSize(22).text('Your ticket', 36, 96)
    doc.fillColor('#2b1718').fontSize(11).text(`Theme: ${input.settings.theme}`, 36, 130)
    doc.text(`Attendee: ${input.attendeeName}`, 36, 148)
    doc.text(`Ticket ID: ${input.ticketId}`, 36, 166)
    doc.text(`Booking: ${input.bookingReference}`, 36, 184)
    if (input.table) {
      doc.text(`Table: ${dinnerTableLabel(input.table)}`, 36, 202)
    }
    const dateY = input.table ? 220 : 202
    doc.text(
      `Date: ${input.settings.eventDate.toLocaleDateString('en-GB', {
        timeZone: 'Africa/Lagos',
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })}`,
      36,
      dateY
    )
    const venueY = dateY + 18
    doc.text(`Venue: ${input.settings.venue}`, 36, venueY)
    doc.text(input.settings.venueAddress, 36, venueY + 18, { width: doc.page.width - 220 })
    doc.text(`Dress code: ${input.settings.dressCode}`, 36, venueY + 60)

    doc.image(qrBuffer, doc.page.width - 156, 120, { width: 120, height: 120 })
    doc.fillColor('#8f142f').fontSize(8).text('Scan at check-in', doc.page.width - 156, 246, { width: 120, align: 'center' })

    doc
      .moveTo(36, doc.page.height - 56)
      .lineTo(doc.page.width - 36, doc.page.height - 56)
      .strokeColor('#b99762')
      .stroke()
    doc.fillColor('#796b64').fontSize(8).text('Divinely Gifted · Lagos Province 38 Teenagers', 36, doc.page.height - 44, {
      align: 'center',
      width: doc.page.width - 72,
    })

    doc.end()
  })
}