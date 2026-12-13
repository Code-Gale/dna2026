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

const COLORS = {
  wine: '#350710',
  primary: '#650b20',
  accent: '#b99762',
  cream: '#f8f0e5',
  card: '#fffaf3',
  ink: '#2b1718',
  muted: '#796b64',
  light: '#a79b90',
}

function formatEventDate(date: Date) {
  return date.toLocaleDateString('en-GB', {
    timeZone: 'Africa/Lagos',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function drawLabelValue(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  width: number,
  label: string,
  value: string,
  valueSize = 11
) {
  doc.fillColor(COLORS.light).font('Helvetica').fontSize(7).text(label.toUpperCase(), x, y, { width, characterSpacing: 0.8 })
  doc
    .fillColor(COLORS.ink)
    .font('Helvetica-Bold')
    .fontSize(valueSize)
    .text(value, x, y + 11, { width, lineGap: 2 })
  const height = doc.heightOfString(value, { width, lineGap: 2 })
  return 11 + height + 10
}

export async function buildTicketPdf(input: TicketPdfInput) {
  ensurePdfKitFonts()
  const qrDataUrl = await QRCode.toDataURL(input.qrPayload, {
    margin: 1,
    width: 280,
    color: { dark: COLORS.wine, light: '#ffffff' },
  })
  const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64')

  const margin = 32
  const doc = new PDFDocument({ size: 'A5', margin: 0 })
  const chunks: Buffer[] = []
  const pageW = doc.page.width
  const pageH = doc.page.height

  return await new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    doc.rect(0, 0, pageW, pageH).fill(COLORS.cream)

    const headerH = 92
    doc.rect(0, 0, pageW, headerH).fill(COLORS.wine)
    doc.rect(0, headerH - 3, pageW, 3).fill(COLORS.accent)

    doc
      .fillColor(COLORS.accent)
      .font('Helvetica-Bold')
      .fontSize(22)
      .text('38', margin, 26, { width: 40, align: 'center' })
    doc.rect(margin, 24, 40, 40).strokeColor(COLORS.accent).lineWidth(1).stroke()

    doc
      .fillColor(COLORS.cream)
      .font('Helvetica')
      .fontSize(7.5)
      .text('LAGOS PROVINCE 38 TEENAGERS', margin + 52, 28, { characterSpacing: 1.2 })
    doc.font('Helvetica-Bold').fontSize(13).text('Dinner & Awards Night', margin + 52, 40, { width: pageW - margin - 52 })
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor(COLORS.accent)
      .text(`2026 · ${input.settings.theme.toUpperCase()}`, margin + 52, 58, { characterSpacing: 0.6 })

    const cardX = margin
    const cardY = headerH + 18
    const cardW = pageW - margin * 2
    const cardH = pageH - cardY - 52
    doc.roundedRect(cardX, cardY, cardW, cardH, 6).fill(COLORS.card)
    doc.roundedRect(cardX, cardY, cardW, cardH, 6).lineWidth(1).strokeColor('#ded1c2').stroke()

    const qrSize = 108
    const qrPad = 10
    const qrX = cardX + cardW - qrSize - qrPad - 20
    const qrY = cardY + 22

    doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(9).text('ADMIT ONE', cardX + 20, cardY + 22, {
      characterSpacing: 1.5,
    })

    doc.roundedRect(qrX - qrPad, qrY - qrPad, qrSize + qrPad * 2, qrSize + qrPad * 2 + 16, 4).fill('#ffffff')
    doc
      .roundedRect(qrX - qrPad, qrY - qrPad, qrSize + qrPad * 2, qrSize + qrPad * 2 + 16, 4)
      .lineWidth(1)
      .strokeColor(COLORS.accent)
      .stroke()
    doc.image(qrBuffer, qrX, qrY, { width: qrSize, height: qrSize })
    doc
      .fillColor(COLORS.primary)
      .font('Helvetica')
      .fontSize(7)
      .text('Scan at check-in', qrX - qrPad, qrY + qrSize + 4, {
        width: qrSize + qrPad * 2,
        align: 'center',
        characterSpacing: 0.5,
      })

    const colW = qrX - cardX - 36
    let cursorY = cardY + 44

    doc.fillColor(COLORS.muted).font('Helvetica').fontSize(7).text('GUEST', cardX + 20, cursorY, { characterSpacing: 0.8 })
    cursorY += 12
    doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(20).text(input.attendeeName, cardX + 20, cursorY, {
      width: colW,
      lineGap: 1,
    })
    cursorY += doc.heightOfString(input.attendeeName, { width: colW, lineGap: 1 }) + 8

    doc
      .moveTo(cardX + 20, cursorY)
      .lineTo(cardX + cardW - 20, cursorY)
      .strokeColor('#e4d8c9')
      .lineWidth(0.5)
      .stroke()
    cursorY += 14

    if (input.table) {
      cursorY += drawLabelValue(
        doc,
        cardX + 20,
        cursorY,
        colW,
        'Table',
        dinnerTableLabel(input.table),
        12
      )
    }

    cursorY += drawLabelValue(doc, cardX + 20, cursorY, colW, 'Date', formatEventDate(input.settings.eventDate))
    cursorY += drawLabelValue(doc, cardX + 20, cursorY, colW, 'Venue', input.settings.venue)
    cursorY += drawLabelValue(doc, cardX + 20, cursorY, colW, 'Address', input.settings.venueAddress, 10)
    cursorY += drawLabelValue(doc, cardX + 20, cursorY, colW, 'Dress code', input.settings.dressCode)

    const metaY = Math.max(cursorY + 6, qrY + qrSize + qrPad + 28)
    doc
      .moveTo(cardX + 20, metaY)
      .lineTo(cardX + cardW - 20, metaY)
      .strokeColor('#e4d8c9')
      .lineWidth(0.5)
      .stroke()

    const metaRowY = metaY + 12
    drawLabelValue(doc, cardX + 20, metaRowY, colW * 0.55, 'Ticket ID', input.ticketId, 10)
    drawLabelValue(doc, cardX + 20 + colW * 0.55, metaRowY, colW * 0.45, 'Booking', input.bookingReference, 10)

    doc
      .moveTo(margin, pageH - 36)
      .lineTo(pageW - margin, pageH - 36)
      .strokeColor(COLORS.accent)
      .lineWidth(0.75)
      .stroke()
    doc
      .fillColor(COLORS.muted)
      .font('Helvetica')
      .fontSize(7)
      .text('Divinely Gifted · Lagos Province 38 Teenagers', margin, pageH - 26, {
        width: pageW - margin * 2,
        align: 'center',
        characterSpacing: 0.4,
      })

    doc.end()
  })
}