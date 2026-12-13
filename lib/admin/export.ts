import ExcelJS from 'exceljs'
import { Booking } from '@/models/Booking'
import { Attendee } from '@/models/Attendee'
import { Payment } from '@/models/Payment'
import { Ticket } from '@/models/Ticket'
import { dinnerTableLabel } from '@/lib/tables'

export async function buildWorkbook(type: string) {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet(type)

  if (type === 'bookings') {
    sheet.columns = [
      { header: 'Reference', key: 'reference', width: 16 },
      { header: 'Contact Name', key: 'contactName', width: 24 },
      { header: 'Contact Email', key: 'contactEmail', width: 28 },
      { header: 'Attendees', key: 'attendeeCount', width: 10 },
      { header: 'Unit Price', key: 'unitPrice', width: 12 },
      { header: 'Total', key: 'totalAmount', width: 12 },
      { header: 'Payment Status', key: 'paymentStatus', width: 18 },
      { header: 'Ticket Status', key: 'ticketStatus', width: 16 },
      { header: 'Created At', key: 'createdAt', width: 22 },
    ]
    const rows = await Booking.find().sort({ createdAt: -1 })
    rows.forEach((row) => sheet.addRow(row.toObject()))
  }

  if (type === 'attendees') {
    sheet.columns = [
      { header: 'Booking Reference', key: 'bookingReference', width: 16 },
      { header: 'Name', key: 'name', width: 24 },
      { header: 'Email', key: 'email', width: 28 },
      { header: 'Phone', key: 'phone', width: 16 },
      { header: 'Zone', key: 'church', width: 24 },
      { header: 'Table', key: 'table', width: 28 },
    ]
    const attendees = await Attendee.find().sort({ createdAt: -1 })
    const bookings = await Booking.find({ _id: { $in: attendees.map((a) => a.bookingId) } })
    const map = new Map(bookings.map((b) => [b._id.toString(), b.reference]))
    attendees.forEach((row) =>
      sheet.addRow({
        bookingReference: map.get(row.bookingId.toString()),
        name: row.name,
        email: row.email,
        phone: row.phone,
        church: row.church,
        table: row.table ? dinnerTableLabel(row.table) : '',
      })
    )
  }

  if (type === 'payments-verified' || type === 'payments-pending' || type === 'payments-rejected') {
    sheet.columns = [
      { header: 'Booking ID', key: 'bookingId', width: 28 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Submitted At', key: 'submittedAt', width: 22 },
      { header: 'Decision At', key: 'decisionAt', width: 22 },
      { header: 'Notes', key: 'notes', width: 30 },
    ]
    const statusMap: Record<string, string> = {
      'payments-verified': 'APPROVED',
      'payments-pending': 'SUBMITTED',
      'payments-rejected': 'REJECTED',
    }
    const payments = await Payment.find({ status: statusMap[type] }).sort({ submittedAt: -1 })
    payments.forEach((row) => sheet.addRow(row.toObject()))
  }

  if (type === 'tickets') {
    sheet.columns = [
      { header: 'Ticket ID', key: 'ticketId', width: 16 },
      { header: 'Booking ID', key: 'bookingId', width: 28 },
      { header: 'Attendee ID', key: 'attendeeId', width: 28 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Issued At', key: 'issuedAt', width: 22 },
      { header: 'Checked In At', key: 'checkedInAt', width: 22 },
    ]
    const tickets = await Ticket.find().sort({ createdAt: -1 })
    tickets.forEach((row) => sheet.addRow(row.toObject()))
  }

  if (type === 'checkins') {
    sheet.columns = [
      { header: 'Ticket ID', key: 'ticketId', width: 16 },
      { header: 'Checked In At', key: 'checkedInAt', width: 22 },
      { header: 'Checked In By', key: 'checkedInBy', width: 28 },
    ]
    const tickets = await Ticket.find({ status: 'CHECKED_IN' }).sort({ checkedInAt: -1 })
    tickets.forEach((row) => sheet.addRow(row.toObject()))
  }

  if (type === 'revenue') {
    sheet.columns = [
      { header: 'Payment Status', key: '_id', width: 18 },
      { header: 'Bookings', key: 'count', width: 12 },
      { header: 'Revenue', key: 'total', width: 16 },
    ]
    const summary = await Booking.aggregate([
      { $group: { _id: '$paymentStatus', count: { $sum: 1 }, total: { $sum: '$totalAmount' } } },
      { $sort: { _id: 1 } },
    ])
    summary.forEach((row) => sheet.addRow(row))
  }

  return workbook
}