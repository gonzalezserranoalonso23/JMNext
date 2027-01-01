import { Types } from 'mongoose'
import PaymentHistory from '../models/paymentHistory.model'

export const PAYMENT_TIME_ZONE = 'America/Mexico_City'

export const paymentDay = (date: Date) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: PAYMENT_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(date)
  const part = (type: string) => parts.find((value) => value.type === type)!.value
  return `${part('year')}-${part('month')}-${part('day')}`
}

export const paymentDayExpression = {
  $dateToString: { date: '$paidAt', format: '%Y-%m-%d', timezone: PAYMENT_TIME_ZONE }
}

export const getVisiblePayment = async (userId: string, now = new Date()) => {
  const today = paymentDay(now)
  const [payment] = await PaymentHistory.aggregate([
    { $match: { user: new Types.ObjectId(userId), status: 'pagado' } },
    { $set: { paymentDay: paymentDayExpression } },
    { $match: { paymentDay: { $ne: null, $lte: today } } },
    { $group: { _id: '$paymentDay', amount: { $sum: '$amount' } } },
    { $sort: { _id: -1 } },
    { $limit: 1 },
    { $project: { _id: 0, date: '$_id', amount: { $round: ['$amount', 2] } } }
  ])
  return payment ? { ...payment, isToday: payment.date === today } : null
}
