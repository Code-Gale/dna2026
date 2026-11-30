import { Booking } from '@/models/Booking'
import { Attendee } from '@/models/Attendee'
import { Ticket } from '@/models/Ticket'

export async function getDashboardStats(from?: Date, to?: Date) {
  const dateFilter =
    from || to
      ? {
          createdAt: {
            ...(from ? { $gte: from } : {}),
            ...(to ? { $lte: to } : {}),
          },
        }
      : {}

  const [
    totalBookings,
    totalAttendees,
    pendingPayments,
    submittedPayments,
    verifiedPayments,
    rejectedPayments,
    ticketsIssued,
    checkedInCount,
    revenueExpected,
    revenueVerified,
    earlyBirdBookings,
    regularBookings,
  ] = await Promise.all([
    Booking.countDocuments(dateFilter),
    Attendee.countDocuments(dateFilter.createdAt ? { createdAt: dateFilter.createdAt } : {}),
    Booking.countDocuments({ ...dateFilter, paymentStatus: 'PENDING' }),
    Booking.countDocuments({ ...dateFilter, paymentStatus: 'PAYMENT_SUBMITTED' }),
    Booking.countDocuments({ ...dateFilter, paymentStatus: 'VERIFIED' }),
    Booking.countDocuments({ ...dateFilter, paymentStatus: 'REJECTED' }),
    Ticket.countDocuments({ status: { $in: ['ISSUED', 'CHECKED_IN'] } }),
    Ticket.countDocuments({ status: 'CHECKED_IN' }),
    Booking.aggregate([{ $match: dateFilter }, { $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
    Booking.aggregate([
      { $match: { ...dateFilter, paymentStatus: 'VERIFIED' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Booking.countDocuments({ ...dateFilter, pricingTier: 'EARLY_BIRD' }),
    Booking.countDocuments({ ...dateFilter, pricingTier: 'REGULAR' }),
  ])

  const registrationTrend = await Booking.aggregate([
    { $match: dateFilter },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ])

  const paymentTrend = await Booking.aggregate([
    { $match: { ...dateFilter, paymentStatus: 'VERIFIED' } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$updatedAt' } },
        count: { $sum: 1 },
        revenue: { $sum: '$totalAmount' },
      },
    },
    { $sort: { _id: 1 } },
  ])

  return {
    totalBookings,
    totalAttendees,
    totalExpectedRevenue: revenueExpected[0]?.total || 0,
    totalVerifiedRevenue: revenueVerified[0]?.total || 0,
    pendingPaymentVerifications: submittedPayments,
    pendingPayments,
    verifiedPayments,
    rejectedPayments,
    ticketsIssued,
    ticketsRemaining: Math.max(totalAttendees - ticketsIssued, 0),
    checkedInCount,
    earlyBirdBookings,
    regularBookings,
    registrationTrend,
    paymentTrend,
  }
}