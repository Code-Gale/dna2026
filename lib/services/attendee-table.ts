import { Attendee } from '@/models/Attendee'
import { isDinnerTableId } from '@/lib/tables'
import { reissueOrIssueAttendeeTicket } from '@/lib/tickets/issue'
import type { Types } from 'mongoose'

export async function assignAttendeeTable(attendeeId: string, table: string, adminId: Types.ObjectId) {
  if (!isDinnerTableId(table)) {
    throw new Error('Invalid table selection')
  }

  const attendee = await Attendee.findByIdAndUpdate(attendeeId, { $set: { table } }, { new: true })
  if (!attendee) throw new Error('Attendee not found')

  const ticketResult = await reissueOrIssueAttendeeTicket(attendee._id, adminId)
  return { attendee, ticket: ticketResult }
}